const { Op } = require('sequelize');
const db = require('../../models');
const { CinemaCluster, Room, Seat, Screening, Movie } = db;
const { slugify } = require('../utils/slug');
const cloudinary = require('../config/cloudinary');

// ─── Helper: Xóa ảnh cũ trên Cloudinary ─────────────────────
const deleteCloudinaryImage = async (url) => {
  if (!url || !url.includes('cloudinary')) return;
  try {
    const parts = url.split('/');
    const uploadIndex = parts.indexOf('upload');
    if (uploadIndex === -1) return;
    const publicIdWithExt = parts.slice(uploadIndex + 2).join('/');
    const public_id = publicIdWithExt.replace(/\.[^/.]+$/, '');
    await cloudinary.uploader.destroy(public_id);
  } catch (e) {
    console.warn('[Cloudinary] Lỗi xóa ảnh cinema:', e.message);
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/cinemas — Public
// ─────────────────────────────────────────────────────────
const getCinemas = async (req, res, next) => {
  try {
    const { city, all } = req.query;
    const where = {};
    if (all !== 'true') {
      where.is_active = true;
    }
    if (city) where.city = city;

    const cinemas = await CinemaCluster.findAll({
      where,
      order: [['name', 'ASC']],
      attributes: ['id', 'name', 'slug', 'address', 'district', 'city', 'image_url', 'amenities', 'hotline', 'is_active'],
      include: [{
        model: db.Cinema, as: 'cinemas',
        attributes: ['id', 'name', 'address', 'district', 'is_active'],
        include: [{ model: Room, as: 'rooms', attributes: ['id', 'name', 'type', 'is_active'] }],
      }],
    });

    res.json({ success: true, data: { clusters: cinemas } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/cinemas/:slug — Public: Chi tiết cụm rạp + phòng
// ─────────────────────────────────────────────────────────
const getCinemaBySlug = async (req, res, next) => {
  try {
    const cinema = await CinemaCluster.findOne({
      where: { slug: req.params.slug, is_active: true },
      include: [{
        model: db.Cinema, as: 'cinemas',
        attributes: ['id', 'name', 'address', 'district', 'is_active'],
        include: [{ model: Room, as: 'rooms', attributes: ['id', 'name', 'type', 'is_active'] }],
      }],
    });

    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy cụm rạp' });

    res.json({ success: true, data: { cinema } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/cinemas — [Admin]
// Nhận ảnh cụm rạp qua multipart/form-data
// ─────────────────────────────────────────────────────────
const createCinema = async (req, res, next) => {
  try {
    const { name, address, district, city, hotline, lat, lng, amenities } = req.body;

    if (!city) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn Tỉnh/Thành phố cho Cụm rạp' });
    }

    // Kiểm tra Tỉnh/Thành phố đã có Cụm rạp chưa
    const existingCity = await CinemaCluster.findOne({ where: { city: city.trim() } });
    if (existingCity) {
      return res.status(400).json({
        success: false,
        message: `Tỉnh/Thành phố "${city}" đã có Cụm rạp (${existingCity.name}). Mỗi Tỉnh/Thành phố chỉ được có 1 Cụm rạp duy nhất!`,
      });
    }

    // Lấy URL ảnh từ Cloudinary
    const image_url = req.file?.path || null;

    let slug = slugify(name);
    const existing = await CinemaCluster.findOne({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;

    const cinema = await CinemaCluster.create({
      name,
      slug,
      address: address || city.trim(),
      district: district || city.trim(),
      city: city.trim(),
      hotline: hotline || null,
      image_url,
      lat: lat ? parseFloat(lat) : null,
      lng: lng ? parseFloat(lng) : null,
      amenities: amenities ? (typeof amenities === 'string' ? JSON.parse(amenities) : amenities) : [],
    });

    res.status(201).json({ success: true, message: 'Tạo cụm rạp thành công', data: { cinema } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// PUT /api/admin/cinemas/:id — [Admin]
// ─────────────────────────────────────────────────────────
const updateCinema = async (req, res, next) => {
  try {
    const cinema = await CinemaCluster.findByPk(req.params.id);
    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy cụm rạp' });

    if (req.body.city && req.body.city.trim() !== cinema.city) {
      const existingCity = await CinemaCluster.findOne({
        where: {
          city: req.body.city.trim(),
          id: { [Op.ne]: cinema.id },
        },
      });
      if (existingCity) {
        return res.status(400).json({
          success: false,
          message: `Tỉnh/Thành phố "${req.body.city}" đã có Cụm rạp (${existingCity.name}).`,
        });
      }
    }

    const updateData = {};
    ['name', 'address', 'district', 'city', 'hotline', 'lat', 'lng', 'is_active']
      .forEach((f) => { if (req.body[f] !== undefined) updateData[f] = req.body[f]; });

    if (req.body.amenities) {
      updateData.amenities = typeof req.body.amenities === 'string'
        ? JSON.parse(req.body.amenities)
        : req.body.amenities;
    }

    // Thay ảnh mới
    if (req.file) {
      await deleteCloudinaryImage(cinema.image_url);
      updateData.image_url = req.file.path;
    }

    await cinema.update(updateData);
    res.json({ success: true, message: 'Cập nhật cụm rạp thành công', data: { cinema } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/admin/cinemas/:id — [Admin]
// ─────────────────────────────────────────────────────────
const deleteCinema = async (req, res, next) => {
  try {
    const cinema = await CinemaCluster.findByPk(req.params.id);
    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy cụm rạp' });

    await deleteCloudinaryImage(cinema.image_url);
    await cinema.destroy();

    res.json({ success: true, message: 'Xóa cụm rạp thành công' });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/admin/cinemas/:id/status — [Admin]
// ─────────────────────────────────────────────────────────
const toggleCinemaStatus = async (req, res, next) => {
  try {
    const cinema = await CinemaCluster.findByPk(req.params.id);
    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy cụm rạp' });

    cinema.is_active = !cinema.is_active;
    await cinema.save();

    res.json({
      success: true,
      message: `Trạng thái cụm rạp đã được đổi thành ${cinema.is_active ? 'hoạt động' : 'ngừng hoạt động'}`,
      data: { cinema },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/cinemas/:clusterId/rooms — [Admin]
// clusterId parameter kept for backward compat but now treated as cinemaId
// ─────────────────────────────────────────────────────────
const createRoom = async (req, res, next) => {
  try {
    const { name, type, total_rows, total_cols, description, custom_seats } = req.body;
    // Accept either cinema_id from body OR cinemaId from params
    const cinema_id = req.body.cinema_id || req.params.clusterId;

    const cinema = await db.Cinema.findByPk(cinema_id);
    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy rạp (cinema)' });

    // Kiểm tra quyền hạn nếu là cinema_manager
    if (req.user.role === 'cinema_manager') {
      const assignment = await db.CinemaManagerAssignment.findOne({
        where: { user_id: req.user.id, cinema_id }
      });
      if (!assignment) {
        return res.status(403).json({ success: false, message: 'Bạn không quản lý rạp này' });
      }
    }

    const room = await Room.create({
      cinema_id,
      name,
      type: type || '2D',
      total_rows: parseInt(total_rows),
      total_cols: parseInt(total_cols),
      description,
      is_active: true
    });

    // Tạo ghế: Theo custom_seats (nếu có) hoặc tự động
    let seats = [];
    const getPriceModifier = (type) => {
      if (type === 'vip') return 1.5;
      if (type === 'couple') return 2.5;
      return 1.0;
    };

    if (custom_seats && Array.isArray(custom_seats)) {
      seats = custom_seats
        .filter(s => s.seat_type !== 'empty')
        .map(s => ({
          room_id: room.id,
          row_label: s.row_label,
          col_number: s.col_number,
          seat_type: s.seat_type || 'standard',
          price_modifier: getPriceModifier(s.seat_type || 'standard')
        }));
    } else {
      const rows = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').slice(0, parseInt(total_rows));
      for (const row of rows) {
        for (let col = 1; col <= parseInt(total_cols); col++) {
          let seatType = 'standard';
          if (row >= 'G' && row <= 'J') seatType = 'vip';
          if (col === 1 || col === parseInt(total_cols)) seatType = 'standard';
          seats.push({ 
            room_id: room.id, 
            row_label: row, 
            col_number: col, 
            seat_type: seatType,
            price_modifier: getPriceModifier(seatType)
          });
        }
      }
    }
    if (seats.length > 0) await db.Seat.bulkCreate(seats);

    // Cập nhật total_screens của cinema
    const roomCount = await db.Room.count({ where: { cinema_id: cinema.id, is_active: true } });
    await cinema.update({ total_screens: roomCount });

    res.status(201).json({ success: true, message: `Tạo phòng chiếu thành công (${seats.length} ghế)`, data: { room } });
  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────────────────
// POST /api/admin/rooms/:id/seats — [Admin]
// ─────────────────────────────────────────────────────────
const generateSeats = async (req, res, next) => {
  try {
    const room_id = req.params.id;
    const { seat_config } = req.body;

    const room = await Room.findByPk(room_id);
    if (!room) return res.status(404).json({ success: false, message: 'Không tìm thấy phòng chiếu' });

    // Kiểm tra quyền hạn nếu là cinema_manager
    if (req.user.role === 'cinema_manager') {
      const assignment = await db.CinemaManagerAssignment.findOne({
        where: { user_id: req.user.id, cinema_id: room.cinema_id }
      });
      if (!assignment) {
        return res.status(403).json({ success: false, message: 'Bạn không quản lý rạp của phòng chiếu này' });
      }
    }

    // Xóa toàn bộ ghế cũ
    await Seat.destroy({ where: { room_id } });

    const seatsToCreate = [];
    seat_config.forEach(cfg => {
      cfg.cols.forEach(col => {
        seatsToCreate.push({
          room_id,
          row_label: cfg.row,
          col_number: col,
          seat_type: cfg.type,
          price_modifier: cfg.price_modifier || 1.00,
        });
      });
    });

    const seats = await Seat.bulkCreate(seatsToCreate);

    res.status(201).json({
      success: true,
      message: `Đã tạo thành công ${seats.length} ghế cho phòng`,
      data: { seats_count: seats.length },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/cinemas/:id/screenings — Public
// ─────────────────────────────────────────────────────────
const getCinemaScreenings = async (req, res, next) => {
  try {
    const cinema_id = req.params.id;
    const { date } = req.query; // YYYY-MM-DD

    const cinema = await CinemaCluster.findByPk(cinema_id);
    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy cụm rạp' });

    const startOfDay = new Date(date + 'T00:00:00+07:00');
    const endOfDay = new Date(date + 'T23:59:59+07:00');

    const screenings = await Screening.findAll({
      include: [
        {
          model: Room,
          as: 'room',
          attributes: ['id', 'name', 'type'],
          include: [{
            model: db.Cinema,
            as: 'cinema',
            where: { cluster_id: cinema_id },
            attributes: []
          }]
        },
        {
          model: Movie,
          as: 'movie',
          attributes: ['id', 'title', 'slug', 'poster_url', 'age_limit', 'duration_min'],
        }
      ],
      where: {
        start_time: {
          [Op.between]: [startOfDay, endOfDay],
        },
        status: 'scheduled',
      },
      order: [['start_time', 'ASC']],
    });

    res.json({ success: true, data: { screenings } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCinemas,
  getCinemaBySlug,
  createCinema,
  updateCinema,
  deleteCinema,
  toggleCinemaStatus,
  createRoom,
  generateSeats,
  getCinemaScreenings,
};
