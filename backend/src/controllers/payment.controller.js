const db = require('../../models');
const redis = require('../config/redis');
const bookingService = require('../services/booking.service');
const vnpayService = require('../services/vnpay.service');
const momoService = require('../services/momo.service');

// Helper: confirm sau thanh toán thành công
async function confirmBooking(bookingId, transactionRef, method, amount) {
  const t = await db.sequelize.transaction();
  try {
    const booking = await db.Booking.findByPk(bookingId, {
      include: [
        { model: db.User, as: 'user', attributes: ['email'] },
        { 
          model: db.Screening, as: 'screening',
          include: [
            { model: db.Movie, as: 'movie', attributes: ['title', 'poster_url'] },
            { 
              model: db.Room, as: 'room', attributes: ['name', 'cinema_id'],
              include: [{ model: db.Cinema, as: 'cinema', attributes: ['name'] }]
            }
          ]
        },
        { model: db.Ticket, as: 'tickets', attributes: ['seat_id', 'seat_label'] }
      ],
      transaction: t,
    });
    if (!booking) throw new Error('Booking not found');

    // [Fix 11] Xác thực số tiền thanh toán thực tế khớp với giá trị đơn hàng
    const expectedAmount = Math.round(parseFloat(booking.final_amount || 0));
    const paidAmount = Math.round(parseFloat(amount || 0));
    if (expectedAmount !== paidAmount) {
      throw new Error(`Số tiền thanh toán (${paidAmount}đ) không khớp với giá trị đơn hàng (${expectedAmount}đ)`);
    }

    await booking.update({ status: 'confirmed', confirmed_at: new Date() }, { transaction: t });
    
    await db.Payment.create({
      booking_id: bookingId,
      gateway: method,
      amount: paidAmount,
      transaction_id: transactionRef,
      status: 'success',
      paid_at: new Date(),
    }, { transaction: t });

    // [Fix 7] Trừ tồn kho F&B an toàn (không để âm kho)
    if (db.BookingFnb && db.CinemaFnbStock) {
      const bookingFnbs = await db.BookingFnb.findAll({ where: { booking_id: bookingId }, transaction: t });
      if (bookingFnbs.length > 0 && booking.screening && booking.screening.room && booking.screening.room.cinema_id) {
        const cinemaId = booking.screening.room.cinema_id;
        for (const bf of bookingFnbs) {
          const stock = await db.CinemaFnbStock.findOne({
            where: { cinema_id: cinemaId, fnb_item_id: bf.fnb_id },
            transaction: t,
            lock: t.LOCK.UPDATE
          });
          if (stock) {
            const newQty = Math.max(0, stock.stock_quantity - bf.quantity);
            await stock.update({ stock_quantity: newQty }, { transaction: t });
          }
        }
      }
    }

    // [Thành viên] Tự động kích hoạt thành viên và tích lũy điểm khi đặt vé thành công
    if (booking.user_id) {
      const [member] = await db.Member.findOrCreate({
        where: { user_id: booking.user_id },
        defaults: {
          points: 0,
          tier: 'silver',
          total_spent: 0,
          current_year_spent: 0,
        },
        transaction: t,
        lock: t.LOCK.UPDATE
      });

      // Kích hoạt vai trò member trong bảng users
      await db.User.update({ role: 'member' }, { where: { id: booking.user_id }, transaction: t });

      let currentPoints = parseInt(member.points || 0);

      const finalAmount = parseFloat(booking.final_amount || 0);
      const newTotalSpent = parseFloat(member.total_spent || 0) + finalAmount;
      const newCurrentYearSpent = parseFloat(member.current_year_spent || 0) + finalAmount;

      // Tích điểm động dựa theo hạng hiện tại của thành viên
      let pointRate = 0.05; // Silver 5%
      if (member.tier === 'gold') pointRate = 0.07;
      else if (member.tier === 'platinum') pointRate = 0.10;

      const earnedPoints = Math.round(finalAmount * pointRate);
      const newPointsBalance = currentPoints + earnedPoints;

      // Nâng hạng thành viên dựa trên current_year_spent trong năm hiện tại
      let newTier = 'silver';
      if (newCurrentYearSpent >= 15000000) newTier = 'platinum';
      else if (newCurrentYearSpent >= 5000000) newTier = 'gold';

      await member.update({
        total_spent: newTotalSpent,
        current_year_spent: newCurrentYearSpent,
        tier: newTier,
        points: newPointsBalance,
      }, { transaction: t });

      if (db.PointTransaction) {
        await db.PointTransaction.create({
          user_id: booking.user_id,
          booking_id: booking.id,
          points_delta: earnedPoints,
          balance_after: newPointsBalance,
          reason: 'booking_reward',
          note: `Tích lũy từ booking ${booking.booking_code}`,
        }, { transaction: t });
      }
    }

    await t.commit();
    // Cleanup Redis
    const seatIds = (booking.tickets || []).map((tk) => tk.seat_id);
    await bookingService.releaseSeats(booking.screening_id, seatIds);
    await redis.del(`booking_session:${bookingId}`);
    await redis.del(`seat_status:${booking.screening_id}`);

    // Gửi email vé
    const targetEmail = booking.user?.email || booking.guest_email;
    if (targetEmail && booking.screening && booking.screening.movie && booking.screening.room && booking.screening.room.cinema) {
      const { sendBookingConfirmEmail } = require('../services/mailer.service');
      const movieTitle = booking.screening.movie.title;
      const posterUrl = booking.screening.movie.poster_url;
      const cinemaName = booking.screening.room.cinema.name;
      const roomName = booking.screening.room.name;
      const screeningTime = new Date(booking.screening.start_time).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });
      const seats = (booking.tickets || []).map(t => t.seat_label).join(', ');

      sendBookingConfirmEmail({
        to: targetEmail,
        bookingCode: booking.booking_code,
        movieTitle,
        screeningTime,
        cinemaName,
        roomName,
        seats,
        amount: booking.final_amount,
        posterUrl
      }).catch(err => console.error('Lỗi khi gửi email vé:', err.message));
    }
  } catch (err) {
    await t.rollback();
    throw err;
  }
}

// POST /api/payments/vnpay
exports.createVnpayPayment = async (req, res) => {
  try {
    const { booking_id } = req.body;
    if (!booking_id) {
      return res.status(400).json({ success: false, message: 'Thiếu mã đơn hàng booking_id' });
    }
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;

    const booking = await db.Booking.findOne({ where: { id: booking_id, status: 'pending' } });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Đơn hàng không tồn tại hoặc không ở trạng thái chờ thanh toán' });
    }

    if (booking.expires_at && new Date(booking.expires_at) < new Date()) {
      return res.status(400).json({ success: false, message: 'Đơn hàng đã hết hạn thanh toán' });
    }

    const isStaff = ['cinema_staff', 'cinema_manager', 'cluster_manager', 'dev', 'investor'].includes(userRole);

    // Kiểm tra quyền đối với khách hàng / khách vãng lai
    if (!isStaff) {
      // Nếu booking thuộc về 1 user khác
      if (booking.user_id && userId && booking.user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền thanh toán đơn hàng này' });
      }
      // Nếu booking thuộc về 1 user cụ thể nhưng client hiện tại chưa gửi token đăng nhập
      if (booking.user_id && !userId) {
        return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để tiếp tục thanh toán đơn hàng của bạn' });
      }
      // Nếu booking là khách vãng lai (user_id = null) và người thanh toán đang đăng nhập -> Tự động liên kết user_id
      if (!booking.user_id && userId) {
        await booking.update({ user_id: userId });
      }
    }

    const ip = req.headers['x-forwarded-for'] || req.ip;
    const { payUrl, txnRef } = vnpayService.createPaymentUrl({ bookingId: booking_id, amount: booking.final_amount, ipAddr: ip });
    return res.json({ success: true, data: { payUrl, txnRef } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/payments/momo
exports.createMomoPayment = async (req, res) => {
  try {
    const { booking_id } = req.body;
    if (!booking_id) {
      return res.status(400).json({ success: false, message: 'Thiếu mã đơn hàng booking_id' });
    }
    const userRole = req.user?.role || null;
    const userId = req.user?.id || null;

    const booking = await db.Booking.findOne({ where: { id: booking_id, status: 'pending' } });
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Đơn hàng không tồn tại hoặc không ở trạng thái chờ thanh toán' });
    }

    if (booking.expires_at && new Date(booking.expires_at) < new Date()) {
      return res.status(400).json({ success: false, message: 'Đơn hàng đã hết hạn thanh toán' });
    }

    const isStaff = ['cinema_staff', 'cinema_manager', 'cluster_manager', 'dev', 'investor'].includes(userRole);

    if (!isStaff) {
      if (booking.user_id && userId && booking.user_id !== userId) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền thanh toán đơn hàng này' });
      }
      if (booking.user_id && !userId) {
        return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để tiếp tục thanh toán đơn hàng của bạn' });
      }
      if (!booking.user_id && userId) {
        await booking.update({ user_id: userId });
      }
    }

    const { payUrl, orderId } = await momoService.createPaymentUrl({
      bookingId: booking_id,
      amount: Math.round(booking.final_amount),
      orderInfo: `Dat ve xem phim - Booking #${booking_id}`,
    });
    return res.json({ success: true, data: { payUrl, orderId } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/payments/momo/ipn  (IPN từ MoMo gọi vào)
exports.momoIpn = async (req, res) => {
  try {
    const body = req.body;
    if (!momoService.verifyIpn(body)) {
      return res.status(400).json({ success: false, message: 'Invalid MoMo signature' });
    }
    const bookingId = body.orderId.split('_')[0];
    const dedupKey = `payment_cb:momo:${body.orderId}`;

    if (await redis.get(dedupKey)) {
      return res.json({ resultCode: 0, message: 'Already processed' });
    }

    if (body.resultCode === 0) {
      await confirmBooking(bookingId, body.orderId, 'momo', body.amount);
      await redis.set(dedupKey, '1', 'EX', 86400);
    }
    // MoMo yêu cầu response 200 với JSON
    return res.json({ resultCode: 0, message: 'Confirmed' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/payments/vnpay/callback  (VNPay redirect về sau khi thanh toán)
exports.vnpayCallback = async (req, res) => {
  try {
    const query = req.query;
    const txnRef = query.vnp_TxnRef;
    const FRONTEND = process.env.FRONTEND_URL || process.env.CLIENT_URL || 'http://localhost:5173';
    const dedupKey = `payment_cb:vnpay:${txnRef}`;

    const bookingId = txnRef ? txnRef.split('_')[0] : null;

    if (await redis.get(dedupKey)) {
      if (bookingId) {
        const b = await db.Booking.findByPk(bookingId);
        if (b && b.booking_channel === 'counter') {
          return res.redirect(`${FRONTEND}/dashboard/walk-in?vnpay_success=${bookingId}`);
        }
      }
      return res.redirect(`${FRONTEND}/payment/result?status=success`);
    }

    if (!vnpayService.verifyCallback(query)) return res.status(400).send('Invalid signature');

    if (query.vnp_ResponseCode === '00') {
      await confirmBooking(bookingId, txnRef, 'vnpay', parseInt(query.vnp_Amount) / 100);
      await redis.set(dedupKey, '1', 'EX', 86400);

      // Phân biệt: Nếu là đặt vé tại quầy bởi nhân viên (booking_channel === 'counter')
      // thì chuyển hướng về màn hình POS quầy với thông tin vé để in.
      // Khách hàng đặt vé online (booking_channel === 'online') vẫn giữ nguyên chuyển hướng về /payment/result
      const booking = await db.Booking.findByPk(bookingId);
      const codeParam = booking?.booking_code ? `&code=${booking.booking_code}` : '';
      if (booking && booking.booking_channel === 'counter') {
        return res.redirect(`${FRONTEND}/dashboard/walk-in?vnpay_success=${bookingId}`);
      }
      return res.redirect(`${FRONTEND}/payment/result?status=success&bookingId=${bookingId}${codeParam}`);
    }

    // Nếu thanh toán thất bại
    if (bookingId) {
      const booking = await db.Booking.findByPk(bookingId);
      const codeParam = booking?.booking_code ? `&code=${booking.booking_code}` : '';
      if (booking && booking.booking_channel === 'counter') {
        return res.redirect(`${FRONTEND}/dashboard/walk-in?vnpay_failed=${bookingId}`);
      }
      return res.redirect(`${FRONTEND}/payment/result?status=failed&bookingId=${bookingId}${codeParam}`);
    }
    return res.redirect(`${FRONTEND}/payment/result?status=failed`);
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/payments/:bookingId  (trạng thái thanh toán của booking)
exports.getPaymentStatus = async (req, res) => {
  try {
    const userId = req.user?.id || null;
    const bookingWhere = userId ? { user_id: userId } : { user_id: null };
    const payment = await db.Payment.findOne({
      where: { booking_id: req.params.bookingId },
      include: [{ model: db.Booking, where: bookingWhere }],
    });
    if (!payment) return res.status(404).json({ success: false, message: 'Không tìm thấy thanh toán' });
    return res.json({ success: true, data: payment });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};