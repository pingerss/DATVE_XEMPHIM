const { Op } = require('sequelize');
const db = require('../../models');
const redis = require('../config/redis');

const { syncMovieStatuses } = require('./movie.controller');

// GET /api/screenings/:id
exports.getScreeningDetail = async (req, res) => {
  try {
    const screening = await db.Screening.findByPk(req.params.id, {
      include: [
        { model: db.Movie, as: 'movie', attributes: ['title', 'duration_min', 'poster_url', 'age_limit'] },
        {
          model: db.Room,
          as: 'room',
          attributes: ['id', 'cinema_id', 'name', 'type', 'total_rows', 'total_cols'],
          include: [{
            model: db.Cinema,
            as: 'cinema',
            attributes: ['id', 'name', 'address', 'city', 'cluster_id'],
            include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['id', 'name', 'address', 'city'] }]
          }]
        },
      ],
    });
    if (!screening) return res.status(404).json({ success: false, message: 'Suất chiếu không tồn tại' });
    const plainScreening = screening.toJSON();
    if (plainScreening.room && plainScreening.room.cinema) {
      plainScreening.room.cluster = plainScreening.room.cinema.cluster;
    }
    return res.json({ success: true, data: plainScreening });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/screenings/:id/seats
exports.getScreeningSeats = async (req, res) => {
  try {
    const { id: screeningId } = req.params;
    const cacheKey = `seat_status:${screeningId}`;

    // 1. Redis cache
    const cached = await redis.get(cacheKey);
    if (cached) return res.json({ success: true, source: 'cache', data: JSON.parse(cached) });

    // 2. Lấy room_id + base_price
    const screening = await db.Screening.findByPk(screeningId, { attributes: ['room_id', 'base_price'] });
    if (!screening) return res.status(404).json({ success: false, message: 'Không tìm thấy suất chiếu' });

    // 3. Query ghế
    const seats = await db.Seat.findAll({
      where: { room_id: screening.room_id, is_active: true },
      order: [['row_label', 'ASC'], ['col_number', 'ASC']],
    });

    // 4. Lấy bảng giá theo seat_type (ScreeningSeatPrice không có seat_id, chỉ có seat_type)
    const seatPrices = await db.ScreeningSeatPrice.findAll({
      where: { screening_id: screeningId },
    });
    const priceByType = Object.fromEntries(seatPrices.map((sp) => [sp.seat_type, parseFloat(sp.price)]));

    // 5. Ghế đã booked (MySQL)
    const bookedSeats = await db.Ticket.findAll({
      include: [{
        model: db.Booking,
        as: 'booking',
        where: { screening_id: screeningId, status: { [Op.in]: ['pending', 'confirmed'] } },
        required: true,
        attributes: [],
      }],
      where: { status: { [Op.in]: ['active', 'used'] } },
      attributes: ['seat_id'],
    });
    const bookedSet = new Set(bookedSeats.map((t) => t.seat_id));

    // 6. Ghế đang bị hold (Redis)
    const holdKeys = await redis.keys(`seat_hold:${screeningId}:*`);
    const heldSet = new Set(holdKeys.map((k) => parseInt(k.split(':')[2])));

    // 7. Merge trạng thái + tính giá
    const result = seats.map((seat) => {
      let status = 'available';
      if (bookedSet.has(seat.id)) status = 'booked';
      else if (heldSet.has(seat.id)) status = 'held';
      const basePrice = parseFloat(screening.base_price);
      
      let fallbackModifier = 1.0;
      if (seat.seat_type === 'vip') fallbackModifier = 1.5;
      else if (seat.seat_type === 'couple') fallbackModifier = 2.5;

      const seatModifier = parseFloat(seat.price_modifier || 1);
      const finalModifier = seatModifier !== 1.0 ? seatModifier : fallbackModifier;

      const price = priceByType[seat.seat_type]
        ?? Math.round(basePrice * finalModifier);
      return {
        id: seat.id,
        row_label: seat.row_label,
        col_number: seat.col_number,
        seat_label: `${seat.row_label}${seat.col_number}`,
        seat_type: seat.seat_type,
        status,
        price,
      };
    });

    // 8. Cache 60s
    await redis.set(cacheKey, JSON.stringify(result), 'EX', 60);
    return res.json({ success: true, source: 'db', data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/admin/screenings
exports.createScreening = async (req, res) => {
  try {
    await syncMovieStatuses();

    const { movie_id, room_id, start_time, base_price, format, language, subtitle } = req.body;

    if (new Date(start_time) < new Date()) {
      return res.status(400).json({ success: false, message: 'Thời gian bắt đầu không được nằm trong quá khứ' });
    }

    // 1. Kiểm tra phim tồn tại và trạng thái
    const movie = await db.Movie.findByPk(movie_id, {
      attributes: ['id', 'title', 'duration_min', 'status', 'release_date', 'end_date']
    });
    if (!movie) return res.status(404).json({ success: false, message: 'Phim không tồn tại' });

    if (movie.status === 'ended' || movie.status === 'hidden') {
      return res.status(400).json({
        success: false,
        message: `Phim "${movie.title}" đã kết thúc công chiếu hoặc bị ẩn, không thể tạo suất chiếu mới!`,
      });
    }

    const screeningDate = start_time.slice(0, 10);
    if (movie.end_date && screeningDate > movie.end_date) {
      return res.status(400).json({
        success: false,
        message: `Suất chiếu (${new Date(start_time).toLocaleDateString('vi-VN')}) vượt quá ngày kết thúc công chiếu của phim (${new Date(movie.end_date).toLocaleDateString('vi-VN')})!`,
      });
    }

    // 2. Lấy cluster_id từ room qua cinema
    const room = await db.Room.findByPk(room_id, {
      include: [{ model: db.Cinema, as: 'cinema', attributes: ['cluster_id'] }]
    });
    if (!room) return res.status(404).json({ success: false, message: 'Phòng chiếu không tồn tại' });
    const clusterId = room.cinema?.cluster_id;

    // 2b. Kiểm tra phân quyền rạp của cinema_manager
    if (req.user.role === 'cinema_manager') {
      const assignment = await db.CinemaManagerAssignment.findOne({
        where: { user_id: req.user.id, is_active: true }
      });
      if (!assignment || assignment.cinema_id !== room.cinema_id) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền tạo suất chiếu cho phòng chiếu này' });
      }
    }

    // 3. Kiểm tra phim đã phân phối cho cụm chưa (cluster_manager hoặc cinema_staff)
    if (req.user.role !== 'dev') {
      const distribution = await db.MovieDistribution.findOne({
        where: {
          movie_id,
          cluster_id: clusterId,
          status: 'active',
          valid_from: { [Op.lte]: new Date() },
          valid_to: { [Op.gte]: new Date() },
          [Op.or]: [
            { cinema_id: null },
            { cinema_id: room.cinema_id }
          ]
        },
      });

      if (!distribution) {
        return res.status(403).json({
          success: false,
          message: 'Phim chưa được phân phối cho cụm này hoặc đã hết hạn/bị đình chỉ',
        });
      }

      // 4. Kiểm tra max_screenings_per_day
      if (distribution.max_screenings_per_day) {
        const today = new Date().toISOString().split('T')[0];
        const startOfDay = new Date(today + 'T00:00:00+07:00');
        const endOfDay = new Date(today + 'T23:59:59+07:00');

        const todayScreenings = await db.Screening.count({
          where: {
            movie_id,
            room_id: { [Op.in]: (await db.Room.findAll({
              include: [{ model: db.Cinema, as: 'cinema', where: { cluster_id: clusterId }, attributes: [] }],
              attributes: ['id']
            })).map(r => r.id) },
            start_time: { [Op.between]: [startOfDay, endOfDay] },
            status: { [Op.in]: ['scheduled', 'ongoing'] },
          },
        });

        if (todayScreenings >= distribution.max_screenings_per_day) {
          return res.status(400).json({
            success: false,
            message: `Cụm rạp đã đạt giới hạn tối đa ${distribution.max_screenings_per_day} suất chiếu/ngày cho phim này`,
          });
        }
      }
    }

    // 5. Tính end_time
    const duration = movie ? movie.duration_min : 120;
    const endTime = new Date(new Date(start_time).getTime() + (duration + 15) * 60000); // +15 phút dọn phòng

    // 6. Kiểm tra xung đột phòng chiếu
    const conflict = await db.Screening.findOne({
      where: {
        room_id,
        status: { [Op.in]: ['scheduled', 'ongoing'] },
        start_time: { [Op.lt]: endTime },
        end_time: { [Op.gt]: start_time },
      },
    });
    if (conflict) return res.status(409).json({ success: false, message: 'Phòng đã có suất trong khung giờ này' });

    // 7. Tạo screening
    const screening = await db.Screening.create({
      movie_id, room_id, start_time, end_time: endTime,
      base_price, format: format || '2D', language: language || 'VI',
      subtitle: subtitle || 'VI', status: 'scheduled',
      created_by: req.user.id,
    });
    return res.status(201).json({ success: true, data: screening });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/admin/screenings/:id
exports.updateScreening = async (req, res) => {
  try {
    await syncMovieStatuses();

    const screening = await db.Screening.findByPk(req.params.id);
    if (!screening) return res.status(404).json({ success: false, message: 'Không tìm thấy suất chiếu' });

    // Kiểm tra phân quyền rạp của cinema_manager
    if (req.user.role === 'cinema_manager') {
      const assignment = await db.CinemaManagerAssignment.findOne({
        where: { user_id: req.user.id, is_active: true }
      });
      const roomOfScreening = await db.Room.findByPk(screening.room_id);
      if (!assignment || !roomOfScreening || assignment.cinema_id !== roomOfScreening.cinema_id) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền chỉnh sửa suất chiếu này' });
      }
    }

    if (screening.status !== 'scheduled')
      return res.status(400).json({ success: false, message: 'Chỉ sửa được suất chưa bắt đầu' });

    const targetRoomId = req.body.room_id || screening.room_id;
    const targetMovieId = req.body.movie_id || screening.movie_id;
    const targetStartTime = req.body.start_time ? new Date(req.body.start_time) : new Date(screening.start_time);

    if (req.body.start_time && targetStartTime < new Date()) {
      return res.status(400).json({ success: false, message: 'Thời gian bắt đầu không được nằm trong quá khứ' });
    }

    const movie = await db.Movie.findByPk(targetMovieId, {
      attributes: ['id', 'title', 'duration_min', 'status', 'release_date', 'end_date']
    });
    if (!movie) return res.status(404).json({ success: false, message: 'Phim không tồn tại' });

    if (movie.status === 'ended' || movie.status === 'hidden') {
      return res.status(400).json({
        success: false,
        message: `Phim "${movie.title}" đã kết thúc công chiếu hoặc bị ẩn, không thể cập nhật suất chiếu!`,
      });
    }

    const screeningDate = targetStartTime.toISOString().slice(0, 10);
    if (movie.end_date && screeningDate > movie.end_date) {
      return res.status(400).json({
        success: false,
        message: `Suất chiếu (${targetStartTime.toLocaleDateString('vi-VN')}) vượt quá ngày kết thúc công chiếu của phim (${new Date(movie.end_date).toLocaleDateString('vi-VN')})!`,
      });
    }

    const duration = movie ? movie.duration_min : 120;
    const newEndTime = new Date(targetStartTime.getTime() + duration * 60000 + 15 * 60000);

    // [Fix 13] Kiểm tra xung đột lịch chiếu trong phòng khi sửa suất chiếu
    const conflict = await db.Screening.findOne({
      where: {
        id: { [Op.ne]: req.params.id },
        room_id: targetRoomId,
        status: { [Op.in]: ['scheduled', 'ongoing'] },
        start_time: { [Op.lt]: newEndTime },
        end_time: { [Op.gt]: targetStartTime },
      },
    });
    if (conflict) {
      return res.status(409).json({ success: false, message: 'Phòng chiếu đã có suất chiếu khác trong khung giờ này' });
    }

    const updatePayload = {
      ...req.body,
      end_time: newEndTime,
    };

    await screening.update(updatePayload);
    await redis.del(`seat_status:${req.params.id}`);
    return res.json({ success: true, data: screening });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/admin/screenings/:id
exports.deleteScreening = async (req, res) => {
  try {
    const screening = await db.Screening.findByPk(req.params.id);
    if (!screening) return res.status(404).json({ success: false, message: 'Không tìm thấy suất chiếu' });

    // Kiểm tra phân quyền rạp của cinema_manager
    if (req.user.role === 'cinema_manager') {
      const assignment = await db.CinemaManagerAssignment.findOne({
        where: { user_id: req.user.id, is_active: true }
      });
      const roomOfScreening = await db.Room.findByPk(screening.room_id);
      if (!assignment || !roomOfScreening || assignment.cinema_id !== roomOfScreening.cinema_id) {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền chỉnh sửa suất chiếu này' });
      }
    }

    if (screening.status === 'finished' || screening.status === 'cancelled') {
      await screening.update({ is_hidden: true });
      return res.json({ success: true, message: 'Đã ẩn suất chiếu khỏi danh sách' });
    }

    const confirmed = await db.Ticket.count({ 
      include: [{ model: db.Booking, as: 'booking', where: { screening_id: req.params.id, status: 'confirmed' }, required: true }],
    });
    if (confirmed > 0) return res.status(400).json({ success: false, message: 'Không thể hủy suất đã có vé xác nhận' });
    await screening.update({ status: 'cancelled' });
    await redis.del(`seat_status:${req.params.id}`);
    return res.json({ success: true, message: 'Đã hủy suất chiếu' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/admin/screenings/:id/cancel-compensate
exports.forceCancelAndCompensate = async (req, res) => {
  const t = await db.sequelize.transaction();
  try {
    const screening = await db.Screening.findByPk(req.params.id, {
      include: [{ model: db.Movie, as: 'movie' }],
      transaction: t,
    });
    
    if (!screening) {
      await t.rollback();
      return res.status(404).json({ success: false, message: 'Không tìm thấy suất chiếu' });
    }
    
    if (screening.status === 'cancelled' || screening.status === 'finished') {
      await t.rollback();
      return res.status(400).json({ success: false, message: 'Suất chiếu đã bị hủy hoặc đã kết thúc' });
    }

    // Kiểm tra phân quyền rạp của cinema_manager
    if (req.user.role === 'cinema_manager') {
      const assignment = await db.CinemaManagerAssignment.findOne({
        where: { user_id: req.user.id, is_active: true }
      });
      const roomOfScreening = await db.Room.findByPk(screening.room_id);
      if (!assignment || !roomOfScreening || assignment.cinema_id !== roomOfScreening.cinema_id) {
        await t.rollback();
        return res.status(403).json({ success: false, message: 'Bạn không có quyền thao tác suất chiếu này' });
      }
    }

    // 1. Lấy tất cả booking đã xác nhận
    const bookings = await db.Booking.findAll({
      where: { screening_id: screening.id, status: 'confirmed' },
      transaction: t,
    });

    // 2. Lặp qua từng booking và xử lý hoàn tiền
    for (const booking of bookings) {
      // a. Cộng điểm vào ví thành viên
      const member = await db.Member.findOne({ where: { user_id: booking.user_id }, transaction: t });
      if (member) {
        const pointsToAdd = parseInt(booking.final_amount);
        const newBalance = member.points + pointsToAdd;
        await member.update({ points: newBalance }, { transaction: t });
        
        // b. Ghi log PointTransaction
        if (db.PointTransaction) {
          await db.PointTransaction.create({
            user_id: booking.user_id,
            booking_id: booking.id,
            points_delta: pointsToAdd,
            balance_after: newBalance,
            reason: 'admin_adjust',
            note: `Hoàn tiền tự động do hủy suất chiếu phim ${screening.movie?.title}`,
          }, { transaction: t });
        }
      }

      // c. Tạo thông báo (In-app Notification)
      if (db.Notification) {
        await db.Notification.create({
          user_id: booking.user_id,
          type: 'booking_cancelled',
          title: 'Hủy suất chiếu & Hoàn tiền',
          body: `Suất chiếu phim ${screening.movie?.title} của bạn đã bị hủy do sự cố. Số tiền vé ${booking.final_amount}đ đã được hoàn thành ${booking.final_amount} điểm vào ví tích lũy của bạn. Xin lỗi vì sự bất tiện này.`,
        }, { transaction: t });
      }

      // d. Đổi trạng thái Booking & Seats
      await booking.update({ status: 'refunded', cancel_reason: 'Sự cố rạp (Hoàn điểm)' }, { transaction: t });
      if (db.BookingSeat) {
        await db.BookingSeat.update({ status: 'cancelled' }, { where: { booking_id: booking.id }, transaction: t });
      }
      if (db.Ticket) {
        await db.Ticket.update({ status: 'cancelled' }, { where: { booking_id: booking.id }, transaction: t });
      }
    }

    // 3. Đánh dấu suất chiếu đã hủy và ẩn
    await screening.update({ status: 'cancelled', is_hidden: true }, { transaction: t });
    
    await t.commit();
    
    // Xóa cache Redis
    await redis.del(`seat_status:${req.params.id}`);
    
    return res.json({ 
      success: true, 
      message: `Đã hủy suất chiếu và hoàn tiền thành điểm cho ${bookings.length} đơn đặt vé.` 
    });
  } catch (err) {
    await t.rollback();
    return res.status(500).json({ success: false, message: err.message });
  }
};