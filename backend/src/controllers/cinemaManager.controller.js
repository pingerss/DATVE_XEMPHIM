const { Op } = require('sequelize');
const db = require('../../models');

// ─────────────────────────────────────────────────────────
// Helper: lấy cinema_id của cinema_manager hiện tại
// ─────────────────────────────────────────────────────────
async function getManagerCinema(userId) {
  const assignment = await db.CinemaManagerAssignment.findOne({
    where: { user_id: userId, is_active: true },
    include: [{ model: db.Cinema, as: 'cinema', include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['id', 'name'] }] }],
  });
  return assignment ? assignment : null;
}

// ─────────────────────────────────────────────────────────
// GET /api/cinema-manager/dashboard
// ─────────────────────────────────────────────────────────
exports.getDashboard = async (req, res) => {
  try {
    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const cinemaId = assignment.cinema_id;
    const cinema = assignment.cinema;

    const today = new Date();
    const startOfDay = new Date(today.toISOString().split('T')[0] + 'T00:00:00');
    const endOfDay = new Date(today.toISOString().split('T')[0] + 'T23:59:59');

    const [screeningsToday, totalStaff] = await Promise.all([
      db.Screening.count({
        include: [{ model: db.Room, as: 'room', where: { cinema_id: cinemaId } }],
        where: { start_time: { [Op.between]: [startOfDay, endOfDay] }, status: { [Op.in]: ['scheduled', 'ongoing'] } },
      }),
      db.StaffAssignment.count({ where: { cinema_id: cinemaId, is_active: true } }),
    ]);

    // Phim đã phân phối đến cụm
    const distributedMovies = await db.MovieDistribution.count({
      where: { cluster_id: cinema.cluster?.id, status: 'active' },
    });

    return res.json({
      success: true,
      data: {
        cinema,
        screenings_today: screeningsToday,
        total_staff: totalStaff,
        distributed_movies: distributedMovies,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

const { syncMovieStatuses } = require('./movie.controller');

// ─────────────────────────────────────────────────────────
// GET /api/cinema-manager/movies — phim đã phân phối đến cụm
// ─────────────────────────────────────────────────────────
exports.getDistributedMovies = async (req, res) => {
  try {
    await syncMovieStatuses();

    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const clusterId = assignment.cinema?.cluster?.id;
    if (!clusterId) return res.status(400).json({ success: false, message: 'Không tìm thấy cụm rạp' });

    const distributions = await db.MovieDistribution.findAll({
      where: {
        cluster_id: clusterId,
        status: 'active',
        [Op.or]: [
          { cinema_id: null },
          { cinema_id: assignment.cinema.id }
        ]
      },
      include: [{
        model: db.Movie,
        as: 'movie',
        where: { status: { [Op.in]: ['now_showing', 'coming_soon'] } },
        attributes: ['id', 'title', 'poster_url', 'duration_min', 'genre', 'status', 'release_date', 'end_date']
      }],
      order: [['created_at', 'DESC']],
    });

    return res.json({ success: true, data: distributions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/cinema-manager/screenings
// ─────────────────────────────────────────────────────────
exports.getScreenings = async (req, res) => {
  try {
    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const { date } = req.query;
    const where = { 
      status: { [Op.in]: ['scheduled', 'ongoing', 'finished', 'cancelled'] },
      is_hidden: false
    };

    if (date) {
      const startOfDay = new Date(date + 'T00:00:00');
      const endOfDay = new Date(date + 'T23:59:59');
      where.start_time = { [Op.between]: [startOfDay, endOfDay] };
    }

    const screenings = await db.Screening.findAll({
      where,
      include: [
        {
          model: db.Room, as: 'room',
          where: { cinema_id: assignment.cinema_id },
          attributes: ['id', 'name', 'type'],
        },
        { model: db.Movie, as: 'movie', attributes: ['id', 'title', 'poster_url', 'duration_min'] },
      ],
      order: [['start_time', 'ASC']],
    });

    return res.json({ success: true, data: screenings });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/cinema-manager/screenings — tạo suất chiếu
// ─────────────────────────────────────────────────────────
exports.createScreening = async (req, res) => {
  try {
    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const { room_id, movie_id, start_time, price_standard, price_vip, price_couple, language, subtitle } = req.body;

    // Kiểm tra phòng thuộc rạp mình
    const room = await db.Room.findOne({ where: { id: room_id, cinema_id: assignment.cinema_id } });
    if (!room) return res.status(403).json({ success: false, message: 'Phòng này không thuộc rạp bạn quản lý' });

    // Kiểm tra phim đã được phân phối đến cụm
    const clusterId = assignment.cinema?.cluster?.id;
    const distribution = await db.MovieDistribution.findOne({
      where: { movie_id, cluster_id: clusterId, status: 'active' },
    });
    if (!distribution) return res.status(403).json({ success: false, message: 'Phim này chưa được phân phối đến cụm rạp' });

    const movie = await db.Movie.findByPk(movie_id);
    const endTime = new Date(new Date(start_time).getTime() + (movie.duration_min + 30) * 60 * 1000);

    const conflict = await db.Screening.findOne({
      where: {
        room_id,
        status: { [Op.in]: ['scheduled', 'ongoing'] },
        start_time: { [Op.lt]: endTime },
        end_time: { [Op.gt]: start_time },
      },
    });
    if (conflict) return res.status(409).json({ success: false, message: 'Phòng chiếu đã có lịch trong khung giờ này' });

    const screening = await db.Screening.create({
      room_id, movie_id, start_time, end_time: endTime,
      language: language || 'VIE', subtitle: subtitle || 'VIE',
      status: 'scheduled', created_by: req.user.id,
    });

    const seatPrices = [];
    if (price_standard) seatPrices.push({ screening_id: screening.id, seat_type: 'standard', price: price_standard });
    if (price_vip) seatPrices.push({ screening_id: screening.id, seat_type: 'vip', price: price_vip });
    if (price_couple) seatPrices.push({ screening_id: screening.id, seat_type: 'couple', price: price_couple });
    if (seatPrices.length) await db.ScreeningSeatPrice.bulkCreate(seatPrices);

    return res.status(201).json({ success: true, message: 'Tạo suất chiếu thành công', data: screening });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/cinema-manager/staff
// ─────────────────────────────────────────────────────────
exports.getStaff = async (req, res) => {
  try {
    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const assignments = await db.StaffAssignment.findAll({
      where: { cinema_id: assignment.cinema_id },
      include: [{ model: db.User, as: 'user', attributes: ['id', 'full_name', 'email', 'phone', 'is_active', 'created_at'] }],
      order: [['created_at', 'DESC']],
    });

    return res.json({ success: true, data: assignments });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/cinema-manager/staff
// ─────────────────────────────────────────────────────────
exports.createStaff = async (req, res) => {
  try {
    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const { email, phone, full_name, password } = req.body;
    if (!full_name || !password) return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });

    const existing = await db.User.findOne({
      where: { [Op.or]: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])] },
    });
    if (existing) return res.status(409).json({ success: false, message: 'Email hoặc SĐT đã tồn tại' });

    const staff = await db.User.create({
      email, phone, full_name, password_hash: password,
      role: 'cinema_staff', is_verified: true, is_active: true,
    });

    await db.StaffAssignment.create({
      user_id: staff.id, cinema_id: assignment.cinema_id, is_active: true, assigned_by: req.user.id,
    });

    return res.status(201).json({ success: true, message: 'Tạo nhân viên thành công', data: staff.toPublicJSON() });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/cinema-manager/staff/:userId/status
// ─────────────────────────────────────────────────────────
exports.toggleStaffStatus = async (req, res) => {
  try {
    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const staffAssignment = await db.StaffAssignment.findOne({
      where: { user_id: req.params.userId, cinema_id: assignment.cinema_id },
    });
    if (!staffAssignment) return res.status(404).json({ success: false, message: 'Nhân viên không thuộc rạp của bạn' });

    const staff = await db.User.findByPk(req.params.userId);
    if (!staff) return res.status(404).json({ success: false, message: 'Không tìm thấy nhân viên' });

    staff.is_active = !staff.is_active;
    await staff.save();
    await staffAssignment.update({ is_active: staff.is_active });

    return res.json({ success: true, message: `${staff.full_name} đã ${staff.is_active ? 'kích hoạt' : 'đình chỉ'}`, data: staff.toPublicJSON() });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/cinema-manager/staff/:userId
// ─────────────────────────────────────────────────────────
exports.removeStaff = async (req, res) => {
  try {
    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const staffAssignment = await db.StaffAssignment.findOne({
      where: { user_id: req.params.userId, cinema_id: assignment.cinema_id },
    });
    if (!staffAssignment) return res.status(404).json({ success: false, message: 'Nhân viên không thuộc rạp của bạn' });

    await staffAssignment.destroy();
    return res.json({ success: true, message: 'Đã xóa nhân viên khỏi rạp' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/cinema-manager/cinema
// ─────────────────────────────────────────────────────────
exports.getCinemaDetails = async (req, res) => {
  try {
    const assignment = await db.CinemaManagerAssignment.findOne({
      where: { user_id: req.user.id, is_active: true },
      include: [{
        model: db.Cinema,
        as: 'cinema',
        include: [
          { model: db.CinemaCluster, as: 'cluster', attributes: ['id', 'name'] },
          { model: db.Room, as: 'rooms' }
        ]
      }],
    });
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });
    return res.json({ success: true, data: assignment.cinema });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/cinema-manager/fnb-stock
// ─────────────────────────────────────────────────────────
exports.getFnbStock = async (req, res) => {
  try {
    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const stocks = await db.CinemaFnbStock.findAll({
      where: { cinema_id: assignment.cinema_id },
      include: [{
        model: db.FnbItem,
        as: 'fnbItem',
        include: [{ model: db.FnbCategory, as: 'category', attributes: ['id', 'name'] }]
      }],
      order: [[{ model: db.FnbItem, as: 'fnbItem' }, 'name', 'ASC']]
    });

    return res.json({ success: true, data: stocks });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// PUT /api/cinema-manager/fnb-stock/:id
// ─────────────────────────────────────────────────────────
exports.updateFnbStock = async (req, res) => {
  try {
    const { stock_quantity } = req.body;
    if (stock_quantity === undefined || isNaN(parseInt(stock_quantity))) {
      return res.status(400).json({ success: false, message: 'Vui lòng cung cấp số lượng tồn kho hợp lệ' });
    }

    const assignment = await getManagerCinema(req.user.id);
    if (!assignment) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào rạp nào' });

    const stock = await db.CinemaFnbStock.findOne({
      where: { id: req.params.id, cinema_id: assignment.cinema_id }
    });
    if (!stock) return res.status(404).json({ success: false, message: 'Không tìm thấy thông tin tồn kho' });

    stock.stock_quantity = parseInt(stock_quantity);
    await stock.save();

    return res.json({ success: true, message: 'Cập nhật tồn kho thành công', data: stock });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
