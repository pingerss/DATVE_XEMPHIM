const { Op } = require('sequelize');
const db = require('../../models');

// ─────────────────────────────────────────────────────────
// POST /api/staff/check-in
// Cinema Staff quét QR hoặc nhập booking_code để check-in vé
// ─────────────────────────────────────────────────────────
exports.checkInTicket = async (req, res) => {
  try {
    const { booking_code, ticket_id } = req.body;
    const staffId = req.user.id;

    // Tìm booking
    const booking = await db.Booking.findOne({
      where: { booking_code, status: 'confirmed' },
      include: [
        {
          model: db.Ticket, as: 'tickets',
          include: [{ model: db.Seat, as: 'seat', attributes: ['row_label', 'col_number'] }],
        },
        {
          model: db.Screening, as: 'screening',
          include: [
            { model: db.Movie, as: 'movie', attributes: ['title', 'poster_url', 'duration_min'] },
            { model: db.Room, as: 'room', attributes: ['name', 'cinema_id'] },
          ],
        },
      ],
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy booking hoặc chưa thanh toán' });
    }

    // Kiểm tra nhân viên thuộc đúng rạp
    const cinemaId = booking.screening?.room?.cinema_id;
    if (req.user.role === 'cinema_staff') {
      const staffAssignment = await db.StaffAssignment.findOne({
        where: { user_id: staffId, cinema_id: cinemaId, is_active: true },
      });
      if (!staffAssignment) {
        return res.status(403).json({
          success: false,
          message: 'Bạn không thuộc rạp này. Vé này thuộc rạp khác.',
        });
      }
    }

    // Kiểm tra suất chiếu — check-in chỉ cho phép trước 30p và sau khi bắt đầu
    const screeningStart = new Date(booking.screening.start_time);
    const now = new Date();
    const diffMinutes = (screeningStart - now) / (1000 * 60);

    if (diffMinutes > 30) {
      return res.status(400).json({
        success: false,
        message: `Suất chiếu chưa mở check-in. Vui lòng quay lại trước ${screeningStart.toLocaleTimeString('vi-VN')} 30 phút.`,
      });
    }

    // Check-in tất cả tickets hoặc 1 ticket cụ thể
    const targetTicketIds = ticket_id
      ? [parseInt(ticket_id)]
      : booking.tickets.filter((t) => !t.is_checked_in && t.status === 'active').map((t) => t.id);

    if (targetTicketIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Tất cả vé đã được check-in hoặc không có vé hợp lệ' });
    }

    // Thực hiện check-in nguyên tử với Transaction để chống quét trùng đồng thời
    const t = await db.sequelize.transaction();
    let checkedInTickets = [];
    try {
      const [updatedCount] = await db.Ticket.update(
        {
          is_checked_in: true,
          checked_in_by: staffId,
          checked_in_at: new Date(),
          status: 'used',
        },
        {
          where: {
            id: { [Op.in]: targetTicketIds },
            is_checked_in: false,
            status: 'active',
          },
          transaction: t,
        }
      );

      if (updatedCount === 0) {
        await t.rollback();
        return res.status(400).json({
          success: false,
          message: 'Vé này vừa được quét check-in trước đó!',
        });
      }

      checkedInTickets = await db.Ticket.findAll({
        where: { id: { [Op.in]: targetTicketIds }, is_checked_in: true },
        include: [{ model: db.Seat, as: 'seat', attributes: ['row_label', 'col_number'] }],
        transaction: t,
      });

      await t.commit();
    } catch (dbErr) {
      await t.rollback();
      throw dbErr;
    }

    return res.json({
      success: true,
      message: `Đã check-in ${checkedInTickets.length} vé thành công`,
      data: {
        booking_code: booking.booking_code,
        movie: booking.screening.movie.title,
        room: booking.screening.room.name,
        start_time: booking.screening.start_time,
        checked_in_tickets: checkedInTickets.length,
        total_tickets: booking.tickets.length,
        seats: checkedInTickets.map((t) => ({
          ticket_id: t.id,
          seat_label: t.seat_label,
          seat_type: t.seat_type,
        })),
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/staff/bookings/lookup?code=XXX
// Cinema Staff tra cứu booking theo code
// ─────────────────────────────────────────────────────────
exports.lookupBooking = async (req, res) => {
  try {
    const { code } = req.query;
    if (!code) return res.status(400).json({ success: false, message: 'Thiếu mã booking' });

    const booking = await db.Booking.findOne({
      where: { booking_code: code },
      include: [
        { model: db.User, as: 'user', attributes: ['full_name', 'email', 'phone'] },
        {
          model: db.Ticket, as: 'tickets',
          include: [{ model: db.Seat, as: 'seat', attributes: ['row_label', 'col_number', 'seat_type'] }],
        },
        {
          model: db.Screening, as: 'screening',
          include: [
            { model: db.Movie, as: 'movie', attributes: ['title', 'poster_url', 'age_limit', 'duration_min'] },
            { model: db.Room, as: 'room', attributes: ['name', 'type', 'cinema_id'] },
          ],
        },
        { model: db.Payment, as: 'payment', attributes: ['gateway', 'status', 'amount', 'paid_at'] },
      ],
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    }

    // Kiểm tra nhân viên thuộc đúng rạp
    const cinemaId = booking.screening?.room?.cinema_id;
    if (req.user.role === 'cinema_staff') {
      const staffAssignment = await db.StaffAssignment.findOne({
        where: { user_id: req.user.id, cinema_id: cinemaId, is_active: true },
      });
      if (!staffAssignment) {
        return res.status(403).json({ success: false, message: 'Booking này thuộc rạp khác' });
      }
    }

    const checkedInCount = booking.tickets.filter((t) => t.is_checked_in).length;

    return res.json({
      success: true,
      data: {
        ...booking.toJSON(),
        checked_in_count: checkedInCount,
        all_checked_in: checkedInCount === booking.tickets.length,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/staff/screenings/today
// Cinema Staff xem danh sách suất chiếu hôm nay
// ─────────────────────────────────────────────────────────
exports.getTodayScreenings = async (req, res) => {
  try {
    const staffId = req.user.id;

    // Tìm rạp mà staff thuộc về
    const assignment = await db.StaffAssignment.findOne({
      where: { user_id: staffId, is_active: true },
    });

    if (!assignment && req.user.role !== 'dev') {
      return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });
    }

    let clusterId = req.query.cluster_id;
    let cinemaId = assignment ? assignment.cinema_id : req.query.cinema_id;
    if (assignment) {
      const cinema = await db.Cinema.findByPk(cinemaId, { attributes: ['cluster_id'] });
      if (cinema) {
        clusterId = cinema.cluster_id;
      }
    }

    const today = new Date();
    const startOfDay = new Date(today.toISOString().split('T')[0] + 'T00:00:00+07:00');
    const endOfDay = new Date(today.toISOString().split('T')[0] + 'T23:59:59+07:00');

    const whereRoom = {};
    if (cinemaId) {
      whereRoom.cinema_id = cinemaId;
    } else if (clusterId) {
      whereRoom['$cinema.cluster_id$'] = clusterId;
    }

    const screenings = await db.Screening.findAll({
      include: [
        {
          model: db.Room, as: 'room',
          where: whereRoom,
          attributes: ['id', 'name', 'type'],
          include: [{ model: db.Cinema, as: 'cinema', attributes: ['cluster_id'] }],
        },
        {
          model: db.Movie, as: 'movie',
          attributes: ['id', 'title', 'poster_url', 'duration_min', 'age_limit'],
        },
      ],
      where: {
        start_time: { [Op.between]: [startOfDay, endOfDay] },
        status: { [Op.in]: ['scheduled', 'ongoing'] },
      },
      order: [['start_time', 'ASC']],
    });

    return res.json({ success: true, data: { screenings, cinema_id: cinemaId, cluster_id: clusterId } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
