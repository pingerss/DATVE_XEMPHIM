const db = require('../../models');
const redis = require('../config/redis');
const bookingService = require('../services/booking.service');
const { Op } = require('sequelize');

// POST /api/bookings/hold — Khách hàng giữ ghế tạm thời (5 phút)
exports.holdTemporarySeats = async (req, res) => {
  try {
    const { screening_id, seat_ids, client_session_id } = req.body;
    if (!screening_id || !seat_ids?.length || !client_session_id) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin giữ ghế' });
    }
    
    // Kiểm tra screening
    const screening = await db.Screening.findByPk(screening_id);
    if (!screening || screening.status !== 'scheduled') {
      return res.status(400).json({ success: false, message: 'Suất chiếu không hợp lệ' });
    }
    
    // Kiểm tra MySQL
    const alreadyBooked = await db.Ticket.findOne({
      where: { seat_id: { [Op.in]: seat_ids }, status: { [Op.in]: ['active', 'used'] } },
      include: [{ model: db.Booking, as: 'booking', where: { screening_id, status: { [Op.in]: ['pending', 'confirmed'] } }, required: true }],
    });
    if (alreadyBooked) {
      return res.status(409).json({ success: false, message: 'Ghế đã có người đặt', seat_id: alreadyBooked.seat_id });
    }

    // Soft Hold 5 phút
    const holdResult = await bookingService.softHoldSeats(screening_id, seat_ids, client_session_id);
    if (!holdResult.success) {
      return res.status(409).json({ success: false, message: holdResult.message || 'Ghế đang được người khác giữ', seat_id: holdResult.conflictSeatId });
    }

    const io = req.app.get('io');
    if (io) {
      await redis.del(`seat_status:${screening_id}`);
      io.to(`screening_${screening_id}`).emit('seat_status_changed');
    }

    return res.json({ success: true, message: 'Giữ ghế thành công (5 phút)' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/bookings/release — Khách hàng bỏ chọn ghế
exports.releaseTemporarySeats = async (req, res) => {
  try {
    const { screening_id, seat_ids, client_session_id } = req.body;
    if (!screening_id || !seat_ids?.length || !client_session_id) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin giải phóng ghế' });
    }
    
    await bookingService.releaseSeats(screening_id, seat_ids, client_session_id);
    
    const io = req.app.get('io');
    if (io) {
      await redis.del(`seat_status:${screening_id}`);
      io.to(`screening_${screening_id}`).emit('seat_status_changed');
    }

    return res.json({ success: true, message: 'Giải phóng ghế thành công' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};


// POST /api/bookings — Customer đặt vé online
exports.createBooking = async (req, res) => {
  const userId = req.user?.id || null;
  let lockAcquired = false;
  try {
    const { screening_id, seat_ids, fnb_items = [], promotion_code, use_points = false, client_session_id, guest_name, guest_email } = req.body;
    if (!screening_id || !seat_ids?.length)
      return res.status(400).json({ success: false, message: 'Thiếu suất chiếu hoặc ghế' });
    if (seat_ids.length > 8)
      return res.status(400).json({ success: false, message: 'Tối đa 8 ghế mỗi lần' });

    // [1] Lock (Dùng client_session_id hoặc guest_email nếu không có userId)
    const lockOwner = userId || client_session_id || guest_email || Date.now().toString();
    lockAcquired = await bookingService.acquireBookingLock(lockOwner);
    if (!lockAcquired) return res.status(429).json({ success: false, message: 'Bạn đang có booking đang xử lý' });

    // [2] Screening
    const screening = await db.Screening.findByPk(screening_id, {
      include: [{
        model: db.Room,
        as: 'room',
        attributes: ['cinema_id'],
        include: [{ model: db.Cinema, as: 'cinema', attributes: ['id', 'cluster_id'] }]
      }]
    });
    if (!screening || screening.status !== 'scheduled')
      return res.status(400).json({ success: false, message: 'Suất chiếu không hợp lệ' });
    if (new Date(screening.start_time) < new Date())
      return res.status(400).json({ success: false, message: 'Suất chiếu đã bắt đầu' });

    // [3] MySQL check
    const alreadyBooked = await db.Ticket.findOne({
      where: { seat_id: { [Op.in]: seat_ids }, status: { [Op.in]: ['active', 'used'] } },
      include: [{ model: db.Booking, as: 'booking', where: { screening_id, status: { [Op.in]: ['pending', 'confirmed'] } }, required: true }],
    });
    if (alreadyBooked)
      return res.status(409).json({ success: false, message: 'Ghế đã có người đặt', seat_id: alreadyBooked.seat_id });

    // [4] Redis hold (Gia hạn từ Soft Hold lên Hard Hold 15 phút, hỗ trợ migration từ client_session_id sang userId)
    const holdOwner = userId || client_session_id;
    const holdResult = await bookingService.holdSeats(screening_id, seat_ids, holdOwner, 900, client_session_id);
    if (!holdResult.success)
      return res.status(409).json({ success: false, message: 'Ghế đang được người khác giữ', seat_id: holdResult.conflictSeatId });

    // [4.5] Kiểm tra tồn kho F&B tại rạp trước khi đặt
    const cinemaId = screening.room?.cinema_id;
    if (fnb_items.length && cinemaId && db.CinemaFnbStock) {
      for (const item of fnb_items) {
        const fnbId = item.fnb_id || item.fnb_item_id;
        const qty = item.quantity || 1;
        const stock = await db.CinemaFnbStock.findOne({
          where: { cinema_id: cinemaId, fnb_item_id: fnbId },
          include: [{ model: db.FnbItem, as: 'fnbItem', attributes: ['name'] }],
        });
        if (!stock || stock.stock_quantity < qty) {
          const itemName = stock?.fnbItem?.name || `Món #${fnbId}`;
          const currentQty = stock ? stock.stock_quantity : 0;
          return res.status(400).json({
            success: false,
            message: `${itemName} chỉ còn ${currentQty} phần trong kho tại rạp, không đủ đáp ứng`,
          });
        }
      }
    }

    // [5] Tính tiền gốc & áp dụng chiết khấu hạng thành viên
    const { seat_total, fnb_total, grand_total } = await bookingService.calculateTotal(screening_id, seat_ids, fnb_items);
    
    // Giảm giá F&B theo hạng thành viên (chỉ áp dụng nếu có userId)
    let discount_fnb = 0;
    let member = null;
    if (userId) {
      member = await db.Member.findOne({ where: { user_id: userId } });
      if (member) {
        if (member.tier === 'gold') {
          discount_fnb = Math.round(parseFloat(fnb_total) * 0.1);
        } else if (member.tier === 'platinum') {
          discount_fnb = Math.round(parseFloat(fnb_total) * 0.2);
        }
      }
    }

    // Áp dụng khuyến mãi Voucher
    let discount_voucher = 0;
    let promotion = null;

    if (promotion_code) {
      promotion = await db.Promotion.findOne({
        where: { code: promotion_code.toUpperCase(), is_active: true },
        include: [{ model: db.PromotionCinema, as: 'promotionCinemas' }]
      });
      if (promotion) {
        const now = new Date();
        const isValidDate = now >= new Date(promotion.valid_from) && now <= new Date(promotion.valid_to);
        const isNotExceeded = !promotion.max_uses || promotion.used_count < promotion.max_uses;
        const satisfiesMinAmount = grand_total >= parseFloat(promotion.min_booking_amount || 0);
        const satisfiesMinSeats = seat_ids.length >= (promotion.min_seats || 1);
        const satisfiesMovie = !promotion.applicable_movie_id || promotion.applicable_movie_id === screening.movie_id;
        
        // 1. Phải có ít nhất 1 rạp được phân phối
        const hasCinemas = promotion.promotionCinemas && promotion.promotionCinemas.length > 0;
        // 2. Rạp của suất chiếu hiện tại PHẢI nằm trong danh sách rạp được phân phối
        const satisfiesCinema = hasCinemas && promotion.promotionCinemas.some(pc => pc.cinema_id === screening.room.cinema_id);
        // 3. Nếu promotion có cluster_id thì phải đúng cluster của rạp
        const satisfiesCluster = !promotion.cluster_id || (screening.room?.cinema?.cluster_id && promotion.cluster_id === screening.room.cinema.cluster_id);

        let satisfiesMember = true;
        if (promotion.is_member_only && !member) {
          satisfiesMember = false;
        }

        if (isValidDate && isNotExceeded && satisfiesMinAmount && satisfiesMinSeats && satisfiesMovie && satisfiesMember && satisfiesCinema && satisfiesCluster) {
          if (promotion.type === 'percent') {
            discount_voucher = (grand_total * parseFloat(promotion.value)) / 100;
            if (promotion.max_discount) discount_voucher = Math.min(discount_voucher, parseFloat(promotion.max_discount));
          } else if (promotion.type === 'fixed') {
            discount_voucher = parseFloat(promotion.value);
          }
          discount_voucher = Math.round(discount_voucher);
        }
      }
    }

    // Sử dụng Điểm Tích Lũy
    let discount_points = 0;
    let points_used = 0;
    if (use_points && member && member.points > 0) {
      const remaining_after_voucher_fnb = Math.max(0, grand_total - discount_voucher - discount_fnb);
      points_used = Math.min(member.points, remaining_after_voucher_fnb);
      discount_points = points_used;
    }

    // Tổng giảm giá & Số tiền thực tế thanh toán
    const total_discount = discount_voucher + discount_fnb + discount_points;
    const finalAmount = Math.max(0, grand_total - total_discount);

    const t = await db.sequelize.transaction();
    try {
      // Khóa và trừ điểm ngay lập tức trong Transaction để chống Race Condition / Double-spending
      if (userId && points_used > 0) {
        const lockedMember = await db.Member.findOne({
          where: { user_id: userId },
          lock: t.LOCK.UPDATE,
          transaction: t,
        });
        if (!lockedMember || lockedMember.points < points_used) {
          await t.rollback();
          return res.status(400).json({ success: false, message: 'Điểm tích lũy không đủ hoặc đã được sử dụng' });
        }
        const newBalance = lockedMember.points - points_used;
        await lockedMember.update({ points: newBalance }, { transaction: t });
      }

      const booking_code = `BK${Date.now().toString(36).toUpperCase()}`;

      const booking = await db.Booking.create({
        booking_code,
        user_id: userId,
        guest_name: guest_name || null,
        guest_email: guest_email || null,
        screening_id,
        status: 'pending',
        seats_count: seat_ids.length,
        tickets_amount: seat_total,
        fnb_amount: fnb_total,
        discount_amount: total_discount,
        final_amount: finalAmount,
        expires_at: new Date(Date.now() + 15 * 60 * 1000),
        booked_at: new Date(),
        booking_channel: 'online',
      }, { transaction: t });

      if (userId && points_used > 0 && db.PointTransaction) {
        const currentMember = await db.Member.findOne({ where: { user_id: userId }, transaction: t });
        await db.PointTransaction.create({
          user_id: userId,
          booking_id: booking.id,
          points_delta: -points_used,
          balance_after: currentMember ? currentMember.points : 0,
          reason: 'promo_redeem',
          note: `Tạm giữ điểm cho đơn đặt vé ${booking.booking_code}`,
        }, { transaction: t });
      }

      if (promotion) {
        await promotion.increment('used_count', { by: 1, transaction: t });
        await db.BookingPromotion.create({
          booking_id: booking.id,
          promotion_id: promotion.id,
          discount_amount: discount_voucher
        }, { transaction: t });
        await db.PromotionUsage.create({
          promotion_id: promotion.id,
          user_id: userId,
          booking_id: booking.id,
          used_at: new Date()
        }, { transaction: t });
      }

      // Lấy thông tin ghế để snapshot vào tickets
      const seats = await db.Seat.findAll({ where: { id: { [Op.in]: seat_ids } } });
      const seatPrices = await db.ScreeningSeatPrice.findAll({
        where: { screening_id },
      });
      const priceByType = Object.fromEntries(seatPrices.map((sp) => [sp.seat_type, parseFloat(sp.price)]));
      const basePrice = parseFloat(screening.base_price);

      await db.Ticket.bulkCreate(
        seats.map((seat) => {
          const price = priceByType[seat.seat_type]
            ?? Math.round(basePrice * parseFloat(seat.price_modifier || 1));
          return {
            booking_id: booking.id,
            seat_id: seat.id,
            seat_label: `${seat.row_label}${seat.col_number || seat.seat_number || ''}`,
            seat_type: seat.seat_type || 'standard',
            price,
            status: 'active',
          };
        }),
        { transaction: t }
      );

      if (fnb_items.length) {
        await db.BookingFnb.bulkCreate(
          fnb_items.map((f) => ({ booking_id: booking.id, fnb_id: f.fnb_id || f.fnb_item_id, quantity: f.quantity || 1 })),
          { transaction: t }
        );
      }
      await t.commit();

      // [6] Redis session + invalidate (lưu cả points_used)
      await redis.set(`booking_session:${booking.id}`, JSON.stringify({ userId, guest_email, guest_name, seat_ids, screening_id, points_used }), 'EX', 900);
      await redis.del(`seat_status:${screening_id}`);

      const io = req.app.get('io');
      if (io) io.to(`screening_${screening_id}`).emit('seat_status_changed');

      return res.status(201).json({
        success: true,
        data: {
          booking_id: booking.id,
          booking_code: booking.booking_code,
          seat_total,
          fnb_total,
          grand_total,
          discount_amount: total_discount,
          discount_fnb,
          discount_voucher,
          discount_points,
          final_amount: finalAmount,
          expires_at: booking.expires_at,
        },
      });
    } catch (dbErr) {
      await t.rollback();
      await bookingService.releaseSeats(screening_id, seat_ids);
      throw dbErr;
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  } finally {
    if (lockAcquired) await bookingService.releaseBookingLock(userId);
  }
};

// POST /api/staff/bookings/walk-in — Cinema Staff đặt vé dùm khách
exports.createWalkInBooking = async (req, res) => {
  try {
    const staffId = req.user.id;
    const {
      screening_id,
      seat_ids,
      customer_name,
      customer_phone,
      customer_user_id,
      fnb_items = [],
      use_points = false,
      payment_method = 'cash'
    } = req.body;

    if (!screening_id || !seat_ids?.length) {
      return res.status(400).json({ success: false, message: 'Thiếu suất chiếu hoặc ghế' });
    }

    if (!customer_name && !customer_user_id) {
      return res.status(400).json({ success: false, message: 'Cần tên khách hoặc ID tài khoản khách' });
    }

    // Kiểm tra screening
    const screening = await db.Screening.findByPk(screening_id, {
      include: [{ model: db.Room, as: 'room', attributes: ['cinema_id'] }],
    });
    if (!screening || screening.status !== 'scheduled') {
      return res.status(400).json({ success: false, message: 'Suất chiếu không hợp lệ' });
    }

    // Kiểm tra nhân viên thuộc đúng rạp
    if (req.user.role === 'cinema_staff') {
      const assignment = await db.StaffAssignment.findOne({
        where: { user_id: staffId, cinema_id: screening.room.cinema_id, is_active: true },
      });
      if (!assignment) {
        return res.status(403).json({ success: false, message: 'Bạn không thuộc rạp này' });
      }
    }

    // Kiểm tra tồn kho F&B tại rạp
    const cinemaId = screening.room?.cinema_id;
    if (fnb_items.length && cinemaId && db.CinemaFnbStock) {
      for (const item of fnb_items) {
        const fnbId = item.fnb_id || item.fnb_item_id;
        const qty = item.quantity || 1;
        const stock = await db.CinemaFnbStock.findOne({
          where: { cinema_id: cinemaId, fnb_item_id: fnbId },
          include: [{ model: db.FnbItem, as: 'fnbItem', attributes: ['name'] }],
        });
        if (!stock || stock.stock_quantity < qty) {
          const itemName = stock?.fnbItem?.name || `Món #${fnbId}`;
          const currentQty = stock ? stock.stock_quantity : 0;
          return res.status(400).json({
            success: false,
            message: `${itemName} chỉ còn ${currentQty} phần trong kho tại rạp`,
          });
        }
      }
    }

    // Kiểm tra ghế đã đặt chưa
    const alreadyBooked = await db.Ticket.findOne({
      where: { seat_id: { [Op.in]: seat_ids }, status: { [Op.in]: ['active', 'used'] } },
      include: [{
        model: db.Booking,
        as: 'booking',
        where: { screening_id, status: { [Op.in]: ['pending', 'confirmed'] } },
        required: true
      }],
    });

    if (alreadyBooked) {
      // Nếu là đơn pending tạo tại quầy (counter), tự động hủy đơn cũ để tạo mới / chuyển phương thức thanh toán
      if (alreadyBooked.booking.status === 'pending' && alreadyBooked.booking.booking_channel === 'counter') {
        await db.Booking.update({ status: 'cancelled', cancelled_at: new Date() }, { where: { id: alreadyBooked.booking.id } });
        await db.Ticket.update({ status: 'cancelled' }, { where: { booking_id: alreadyBooked.booking.id } });
      } else {
        return res.status(409).json({ success: false, message: 'Ghế đã có người đặt', seat_id: alreadyBooked.seat_id });
      }
    }

    // Tính tiền gốc
    const { seat_total, fnb_total, grand_total } = await bookingService.calculateTotal(screening_id, seat_ids, fnb_items);

    // Tính toán chiết khấu F&B theo hạng thành viên
    let discount_fnb = 0;
    let member = null;
    if (customer_user_id) {
      member = await db.Member.findOne({ where: { user_id: customer_user_id } });
      if (member) {
        if (member.tier === 'gold') {
          discount_fnb = Math.round(parseFloat(fnb_total) * 0.1);
        } else if (member.tier === 'platinum') {
          discount_fnb = Math.round(parseFloat(fnb_total) * 0.2);
        }
      }
    }

    // Tiêu điểm tích lũy
    let discount_points = 0;
    let points_used = 0;
    if (use_points && member && member.points > 0) {
      points_used = Math.min(member.points, grand_total - discount_fnb);
      discount_points = points_used;
    }

    const total_discount = discount_fnb + discount_points;
    const finalAmount = Math.max(0, grand_total - total_discount);

    const t = await db.sequelize.transaction();
    try {
      const booking_code = `WK${Date.now().toString(36).toUpperCase()}`;

      let booking;
      if (payment_method === 'vnpay') {
        booking = await db.Booking.create({
          booking_code,
          user_id: customer_user_id || null,
          guest_name: customer_user_id ? null : customer_name,
          guest_phone: customer_user_id ? null : customer_phone,
          screening_id,
          status: 'pending',
          seats_count: seat_ids.length,
          tickets_amount: seat_total,
          fnb_amount: fnb_total,
          discount_amount: total_discount,
          final_amount: finalAmount,
          booked_at: new Date(),
          expires_at: new Date(Date.now() + 15 * 60 * 1000), // 15 phút
          booking_channel: 'counter',
          booked_by: staffId,
        }, { transaction: t });
      } else {
        booking = await db.Booking.create({
          booking_code,
          user_id: customer_user_id || null,
          guest_name: customer_user_id ? null : customer_name,
          guest_phone: customer_user_id ? null : customer_phone,
          screening_id,
          status: 'confirmed',
          seats_count: seat_ids.length,
          tickets_amount: seat_total,
          fnb_amount: fnb_total,
          discount_amount: total_discount,
          final_amount: finalAmount,
          booked_at: new Date(),
          confirmed_at: new Date(),
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000), // Đơn đã thanh toán thành công
          booking_channel: 'counter',
          booked_by: staffId,
        }, { transaction: t });
      }

      // Tạo tickets
      const seats = await db.Seat.findAll({ where: { id: { [Op.in]: seat_ids } } });
      const seatPrices = await db.ScreeningSeatPrice.findAll({
        where: { screening_id },
      });
      const priceByType = Object.fromEntries(seatPrices.map((sp) => [sp.seat_type, parseFloat(sp.price)]));
      const basePrice = parseFloat(screening.base_price);

      await db.Ticket.bulkCreate(
        seats.map((seat) => {
          const price = priceByType[seat.seat_type]
            ?? Math.round(basePrice * parseFloat(seat.price_modifier || 1));
          return {
            booking_id: booking.id,
            seat_id: seat.id,
            seat_label: `${seat.row_label}${seat.col_number || ''}`,
            seat_type: seat.seat_type || 'standard',
            price,
            status: 'active',
          };
        }),
        { transaction: t }
      );

      if (fnb_items.length) {
        await db.BookingFnb.bulkCreate(
          fnb_items.map((f) => ({ booking_id: booking.id, fnb_id: f.fnb_id || f.fnb_item_id, quantity: f.quantity || 1 })),
          { transaction: t }
        );

        // Trừ tồn kho F&B nếu thanh toán tiền mặt thành công
        if (payment_method === 'cash' && db.CinemaFnbStock && cinemaId) {
          for (const f of fnb_items) {
            const fnbId = f.fnb_id || f.fnb_item_id;
            const quantity = f.quantity || 1;
            const stock = await db.CinemaFnbStock.findOne({
              where: { cinema_id: cinemaId, fnb_item_id: fnbId },
              transaction: t,
              lock: t.LOCK.UPDATE
            });
            if (stock) {
              const newQty = Math.max(0, stock.stock_quantity - quantity);
              await stock.update({ stock_quantity: newQty }, { transaction: t });
            }
          }
        }
      }

      if (payment_method === 'cash') {
        // Tạo payment (cash tại quầy)
        await db.Payment.create({
          booking_id: booking.id,
          gateway: 'cash',
          amount: finalAmount,
          status: 'success',
          paid_at: new Date(),
        }, { transaction: t });

        // Cập nhật Loyalty Points & Hạng Thành Viên cho Khách Hàng (nếu có tài khoản khách)
        if (customer_user_id) {
          const [memberRecord] = await db.Member.findOrCreate({
            where: { user_id: customer_user_id },
            defaults: { points: 0, tier: 'silver', total_spent: 0, current_year_spent: 0 },
            transaction: t,
            lock: t.LOCK.UPDATE
          });

          await db.User.update({ role: 'member' }, { where: { id: customer_user_id }, transaction: t });

          let currentPoints = parseInt(memberRecord.points || 0);

          if (points_used > 0) {
            currentPoints = currentPoints - points_used;
            if (db.PointTransaction) {
              await db.PointTransaction.create({
                user_id: customer_user_id, booking_id: booking.id, points_delta: -points_used, balance_after: currentPoints,
                reason: 'promo_redeem', note: `Tiêu điểm đặt vé tại quầy: ${booking.booking_code}`,
              }, { transaction: t });
            }
          }

          let pointRate = 0.05;
          if (memberRecord.tier === 'gold') pointRate = 0.07;
          else if (memberRecord.tier === 'platinum') pointRate = 0.10;

          const earnedPoints = Math.round(finalAmount * pointRate);
          const newPointsBalance = currentPoints + earnedPoints;
          const newTotalSpent = parseFloat(memberRecord.total_spent || 0) + finalAmount;
          const newCurrentYearSpent = parseFloat(memberRecord.current_year_spent || 0) + finalAmount;

          let newTier = 'silver';
          if (newCurrentYearSpent >= 15000000) newTier = 'platinum';
          else if (newCurrentYearSpent >= 5000000) newTier = 'gold';

          await memberRecord.update({ total_spent: newTotalSpent, current_year_spent: newCurrentYearSpent, tier: newTier, points: newPointsBalance }, { transaction: t });

          if (db.PointTransaction) {
            await db.PointTransaction.create({
              user_id: customer_user_id, booking_id: booking.id, points_delta: earnedPoints, balance_after: newPointsBalance,
              reason: 'booking_reward', note: `Tích lũy đặt vé tại quầy: ${booking.booking_code}`,
            }, { transaction: t });
          }
        }
      }

      await t.commit();

      if (payment_method === 'vnpay') {
        // Lưu booking_session giống online booking để trừ điểm sau
        await redis.set(`booking_session:${booking.id}`, JSON.stringify({ userId: customer_user_id, guest_name: customer_name, seat_ids, screening_id, points_used }), 'EX', 900);
      } else {
        // [CASH] Giải phóng soft hold trong Redis vì vé đã confirmed
        await bookingService.releaseSeats(screening_id, seat_ids);
      }

      // Invalidate cache
      await redis.del(`seat_status:${screening_id}`);

      const io = req.app.get('io');
      if (io) io.to(`screening_${screening_id}`).emit('seat_status_changed');

      // Lấy đầy đủ dữ liệu chi tiết vé & hóa đơn cho POS Ticket Receipt
      const fullBooking = await db.Booking.findByPk(booking.id, {
        include: [
          {
            model: db.Ticket,
            as: 'tickets',
            include: [{ model: db.Seat, as: 'seat', attributes: ['row_label', 'col_number', 'seat_type'] }]
          },
          {
            model: db.Screening,
            as: 'screening',
            include: [
              { model: db.Movie, as: 'movie', attributes: ['title', 'duration_min', 'poster_url', 'age_limit'] },
              {
                model: db.Room,
                as: 'room',
                attributes: ['name'],
                include: [{
                  model: db.Cinema,
                  as: 'cinema',
                  attributes: ['name', 'address'],
                  include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['name', 'address'] }]
                }]
              }
            ]
          },
          { model: db.Payment, as: 'payment', attributes: ['gateway', 'status', 'paid_at', 'amount'] },
          { model: db.User, as: 'user', attributes: ['full_name', 'email', 'phone'] }
        ]
      });

      const fullJson = fullBooking ? fullBooking.toJSON() : booking.toJSON();
      if (fullJson.screening?.room?.cinema) {
        fullJson.screening.room.cluster = fullJson.screening.room.cinema.cluster;
      }

      let fnbDetails = [];
      if (fnb_items.length) {
        const fnbIds = fnb_items.map(f => f.fnb_id || f.fnb_item_id);
        const dbFnbs = await db.FnbItem.findAll({ where: { id: { [Op.in]: fnbIds } } });
        const fnbMap = Object.fromEntries(dbFnbs.map(f => [f.id, f]));
        fnbDetails = fnb_items.map(f => {
          const id = f.fnb_id || f.fnb_item_id;
          const item = fnbMap[id];
          return {
            id,
            name: item ? item.name : `Món #${id}`,
            quantity: f.quantity || 1,
            price: item ? parseFloat(item.price) : 0,
            total: (item ? parseFloat(item.price) : 0) * (f.quantity || 1)
          };
        });
      }
      fullJson.booking_id = booking.id;
      fullJson.id = booking.id;
      fullJson.fnb_details = fnbDetails;
      fullJson.staff_name = req.user.full_name || 'Nhân viên quầy';
      fullJson.payment_method = payment_method;

      return res.status(201).json({
        success: true,
        message: 'Tạo đơn hàng thành công',
        data: fullJson,
      });
    } catch (dbErr) {
      await t.rollback();
      throw dbErr;
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/bookings/:id
exports.getBookingDetail = async (req, res) => {
  try {
    const bookingId = req.params.id;
    const { code, phone, email, client_session_id } = req.query;

    const booking = await db.Booking.findByPk(bookingId, {
      include: [
        { model: db.Ticket, as: 'tickets', include: [{ model: db.Seat, as: 'seat', attributes: ['row_label', 'col_number', 'seat_type'] }] },
        { model: db.Screening, as: 'screening', include: [
          { model: db.Movie, as: 'movie', attributes: ['title', 'poster_url'] },
          {
            model: db.Room,
            as: 'room',
            attributes: ['name'],
            include: [{
              model: db.Cinema,
              as: 'cinema',
              attributes: ['name', 'address'],
              include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['name', 'address'] }]
            }]
          },
        ]},
        { model: db.Payment, as: 'payment', attributes: ['gateway', 'status', 'paid_at', 'amount'] },
        { model: db.User, as: 'user', attributes: ['full_name', 'email', 'phone'] },
      ],
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy thông tin đơn đặt vé' });
    }

    // Kiểm tra quyền xem:
    // 1. Quản lý, nhân viên, dev, investor: được phép xem
    const isStaff = req.user && ['dev', 'investor', 'cluster_manager', 'cinema_manager', 'cinema_staff'].includes(req.user.role);
    if (isStaff) {
      // Cho phép xem
    }
    // 2. Khách hàng đã đăng nhập:
    else if (req.user && req.user.role === 'customer') {
      if (booking.user_id && booking.user_id !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền xem đơn đặt vé này' });
      }
    }
    // 3. Khách vãng lai (hoặc chưa đăng nhập):
    else {
      // Nếu booking thuộc về 1 user cụ thể (có tài khoản) nhưng client lại chưa đăng nhập
      if (booking.user_id !== null && !code) {
        return res.status(401).json({
          success: false,
          message: 'Đơn đặt vé thuộc về tài khoản thành viên. Vui lòng đăng nhập để xem thông tin.',
        });
      }

      // Nếu có truyền mã code thì phải khớp
      if (code && booking.booking_code !== code) {
        return res.status(403).json({ success: false, message: 'Mã đặt vé không chính xác' });
      }
    }

    const bookingJson = booking.toJSON();
    if (bookingJson.screening && bookingJson.screening.room && bookingJson.screening.room.cinema) {
      bookingJson.screening.room.cluster = bookingJson.screening.room.cinema.cluster;
    }
    const ttl = await redis.ttl(`booking_session:${req.params.id}`);
    return res.json({ success: true, data: { ...bookingJson, remaining_seconds: Math.max(0, ttl) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/bookings/history
exports.getUserBookings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const where = { user_id: req.user.id };
    if (status) where.status = status;
    const { rows, count } = await db.Booking.findAndCountAll({
      where,
      include: [
        {
          model: db.Screening,
          as: 'screening',
          include: [
            { model: db.Movie, as: 'movie', attributes: ['title', 'poster_url'] },
            {
              model: db.Room,
              as: 'room',
              include: [{
                model: db.Cinema,
                as: 'cinema',
                include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['name'] }]
              }]
            }
          ]
        },
        {
          model: db.Ticket,
          as: 'tickets',
          attributes: ['id', 'status', 'seat_label']
        }
      ],
      order: [['booked_at', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    const rowsJson = rows.map(row => {
      const plain = row.toJSON();
      if (plain.screening && plain.screening.room && plain.screening.room.cinema) {
        plain.screening.room.cluster = plain.screening.room.cinema.cluster;
      }
      return plain;
    });
    return res.json({ success: true, data: rowsJson, pagination: { total: count, page: +page, limit: +limit } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/bookings/:id/cancel
exports.cancelBooking = async (req, res) => {
  try {
    const where = { id: req.params.id };
    // Customer chỉ hủy booking của mình
    if (req.user.role === 'customer') {
      where.user_id = req.user.id;
    }

    const booking = await db.Booking.findOne({
      where,
      include: [
        { model: db.Ticket, as: 'tickets', attributes: ['seat_id'] },
        { model: db.Screening, as: 'screening', attributes: ['start_time'] }
      ],
    });
    if (!booking) return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    if (booking.status === 'cancelled') return res.status(400).json({ success: false, message: 'Booking đã bị hủy từ trước' });
    if (booking.status === 'refunded') return res.status(400).json({ success: false, message: 'Booking đã được hoàn tiền' });
    if (booking.status === 'expired') return res.status(400).json({ success: false, message: 'Booking đã hết hạn' });

    let isRefundFlow = false;
    if (booking.status === 'confirmed') {
      // Kiểm tra suất chiếu bắt đầu sau ít nhất 2 giờ
      const startTime = new Date(booking.screening.start_time);
      const now = new Date();
      const diffHours = (startTime - now) / (1000 * 60 * 60);
      if (diffHours < 2) {
        return res.status(400).json({ success: false, message: 'Chỉ được hủy vé đã thanh toán trước giờ chiếu ít nhất 2 tiếng' });
      }
      isRefundFlow = true;
    }

    const seatIds = booking.tickets.map((t) => t.seat_id);

    const t = await db.sequelize.transaction();
    try {
      if (isRefundFlow) {
        // Tìm payment thành công của booking này
        const payment = await db.Payment.findOne({ where: { booking_id: booking.id, status: 'success' }, transaction: t });
        const paymentId = payment ? payment.id : null;

        // Cập nhật trạng thái booking sang refunded
        await booking.update({
          status: 'refunded',
          cancelled_at: new Date(),
          cancelled_by: req.user.id
        }, { transaction: t });

        // Tạo bản ghi hoàn tiền
        await db.Refund.create({
          booking_id: booking.id,
          payment_id: paymentId,
          amount: booking.final_amount,
          reason: req.body.reason || 'Khách hàng yêu cầu hủy vé',
          status: 'processed',
          requested_at: new Date(),
          processed_at: new Date(),
          processed_by: req.user.id,
        }, { transaction: t });
      } else {
        // Hủy booking chưa thanh toán bình thường
        await booking.update({
          status: 'cancelled',
          cancelled_at: new Date(),
          cancelled_by: req.user.id
        }, { transaction: t });

        // [Fix 6] Hoàn lại lượt dùng voucher khuyến mãi nếu chưa thanh toán
        if (db.BookingPromotion && db.Promotion) {
          const bookingPromos = await db.BookingPromotion.findAll({ where: { booking_id: booking.id }, transaction: t });
          for (const bp of bookingPromos) {
            const promo = await db.Promotion.findByPk(bp.promotion_id, { transaction: t });
            if (promo && promo.used_count > 0) {
              await promo.decrement('used_count', { by: 1, transaction: t });
            }
            if (db.PromotionUsage) {
              await db.PromotionUsage.destroy({ where: { booking_id: booking.id, promotion_id: bp.promotion_id }, transaction: t });
            }
          }
        }

        // [Fix 5] Hoàn trả lại điểm tích lũy đã tạm giữ cho đơn hàng chưa thanh toán
        if (booking.user_id && db.PointTransaction && db.Member) {
          const pointTx = await db.PointTransaction.findOne({
            where: { booking_id: booking.id, reason: 'promo_redeem' },
            transaction: t,
          });
          if (pointTx) {
            const pointsToRefund = Math.abs(pointTx.points_delta);
            const member = await db.Member.findOne({ where: { user_id: booking.user_id }, transaction: t });
            if (member) {
              const newBal = member.points + pointsToRefund;
              await member.update({ points: newBal }, { transaction: t });
              await db.PointTransaction.create({
                user_id: booking.user_id,
                booking_id: booking.id,
                points_delta: pointsToRefund,
                balance_after: newBal,
                reason: 'booking_expired',
                note: `Hoàn trả điểm do hủy đơn hàng ${booking.booking_code}`,
              }, { transaction: t });
            }
          }
        }
      }

      // Cập nhật tất cả vé sang cancelled
      await db.Ticket.update(
        { status: 'cancelled' },
        { where: { booking_id: booking.id }, transaction: t }
      );

      await t.commit();
    } catch (err) {
      await t.rollback();
      throw err;
    }

    // Giải phóng ghế trong Redis (nếu có)
    await bookingService.releaseSeats(booking.screening_id, seatIds);
    await redis.del(`booking_session:${req.params.id}`);
    await redis.del(`seat_status:${booking.screening_id}`);

    const io = req.app.get('io');
    if (io) io.to(`screening_${booking.screening_id}`).emit('seat_status_changed');

    return res.json({
      success: true,
      message: isRefundFlow ? 'Đã hủy vé và thực hiện hoàn tiền thành công' : 'Đã hủy booking chưa thanh toán'
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/staff/bookings/cluster — Staff/ClusterManager xem bookings theo cluster
exports.getClusterBookings = async (req, res) => {
  try {
    let { cluster_id, page = 1, limit = 1000, status, startDate, endDate } = req.query;

    if (!cluster_id) {
      if (req.user.role === 'cluster_manager') {
        const cmAssign = await db.ClusterManagerAssignment.findOne({ where: { user_id: req.user.id, is_active: true } });
        if (cmAssign) cluster_id = cmAssign.cluster_id;
      } else if (req.user.role === 'cinema_manager') {
        const cinmAssign = await db.CinemaManagerAssignment.findOne({
          where: { user_id: req.user.id, is_active: true },
          include: [{ model: db.Cinema, as: 'cinema', attributes: ['cluster_id'] }]
        });
        if (cinmAssign && cinmAssign.cinema) cluster_id = cinmAssign.cinema.cluster_id;
      } else if (req.user.role === 'cinema_staff') {
        const staffAssign = await db.StaffAssignment.findOne({
          where: { user_id: req.user.id, is_active: true },
          include: [{ model: db.Cinema, as: 'cinema', attributes: ['cluster_id'] }]
        });
        if (staffAssign && staffAssign.cinema) cluster_id = staffAssign.cinema.cluster_id;
      }
    }

    if (!cluster_id && req.user.role !== 'dev') {
      return res.status(400).json({ success: false, message: 'Thiếu cluster_id hoặc bạn chưa được gán vào cụm rạp' });
    }

    const where = {};
    if (status) where.status = status;
    
    if (startDate && endDate) {
      where.booked_at = {
        [Op.between]: [
          new Date(startDate + 'T00:00:00+07:00'),
          new Date(endDate + 'T23:59:59+07:00'),
        ],
      };
    } else if (startDate) {
      where.booked_at = {
        [Op.gte]: new Date(startDate + 'T00:00:00+07:00'),
      };
    } else if (endDate) {
      where.booked_at = {
        [Op.lte]: new Date(endDate + 'T23:59:59+07:00'),
      };
    }

    const { rows, count } = await db.Booking.findAndCountAll({
      where,
      include: [
        {
          model: db.Screening, as: 'screening',
          required: true,
          include: [
            { model: db.Movie, as: 'movie', attributes: ['title', 'poster_url'] },
            {
              model: db.Room, as: 'room',
              attributes: ['name', 'type'],
              include: [{
                model: db.Cinema,
                as: 'cinema',
                where: { cluster_id },
                attributes: []
              }]
            },
          ],
        },
        { model: db.User, as: 'user', attributes: ['full_name', 'email', 'phone'] },
      ],
      order: [['booked_at', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });

    let totalRevenue = 0;
    if (rows.length > 0) {
      totalRevenue = rows.reduce((sum, booking) => {
        if (booking.status === 'confirmed') {
          return sum + parseFloat(booking.final_amount || 0);
        }
        return sum;
      }, 0);
    }

    return res.json({
      success: true,
      data: rows,
      total_revenue: totalRevenue,
      pagination: { total: count, page: +page, limit: +limit },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/staff/bookings/users/lookup?search=sdt_hoac_email
exports.lookupCustomer = async (req, res) => {
  try {
    const { search } = req.query;
    if (!search) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin tìm kiếm' });
    }

    const user = await db.User.findOne({
      where: {
        role: { [Op.in]: ['customer', 'member'] },
        [Op.or]: [
          { email: search },
          { phone: search }
        ]
      },
      include: [{ model: db.Member, as: 'member' }],
      attributes: ['id', 'full_name', 'email', 'phone', 'role']
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy khách hàng thành viên' });
    }

    return res.json({ success: true, data: user });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/staff/bookings/:id/status
exports.getBookingStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await db.Booking.findByPk(id, {
      include: [
        {
          model: db.Ticket,
          as: 'tickets',
          include: [{ model: db.Seat, as: 'seat', attributes: ['row_label', 'col_number', 'seat_type'] }]
        },
        {
          model: db.Screening,
          as: 'screening',
          include: [
            { model: db.Movie, as: 'movie', attributes: ['title', 'duration_min', 'poster_url', 'age_limit'] },
            {
              model: db.Room,
              as: 'room',
              attributes: ['name'],
              include: [{
                model: db.Cinema,
                as: 'cinema',
                attributes: ['name', 'address'],
                include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['name', 'address'] }]
              }]
            }
          ]
        },
        { model: db.Payment, as: 'payment', attributes: ['gateway', 'status', 'paid_at', 'amount'] },
        { model: db.User, as: 'user', attributes: ['full_name', 'email', 'phone'] }
      ]
    });
    if (!booking) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
    
    const plain = booking.toJSON();
    if (plain.screening?.room?.cinema) {
      plain.screening.room.cluster = plain.screening.room.cinema.cluster;
    }

    if (db.BookingFnb && db.FnbItem) {
      const bfList = await db.BookingFnb.findAll({ where: { booking_id: id } });
      if (bfList.length) {
        const fnbIds = bfList.map(b => b.fnb_id);
        const fnbs = await db.FnbItem.findAll({ where: { id: { [Op.in]: fnbIds } } });
        const fnbMap = Object.fromEntries(fnbs.map(f => [f.id, f]));
        plain.fnb_details = bfList.map(b => {
          const item = fnbMap[b.fnb_id];
          return {
            id: b.fnb_id,
            name: item ? item.name : `Món #${b.fnb_id}`,
            quantity: b.quantity,
            price: item ? parseFloat(item.price) : 0,
            total: (item ? parseFloat(item.price) : 0) * b.quantity
          };
        });
      }
    }

    plain.staff_name = req.user?.full_name || 'Nhân viên quầy';

    return res.json({
      success: true,
      data: {
        status: booking.status,
        booking_code: booking.booking_code,
        booking: plain
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};