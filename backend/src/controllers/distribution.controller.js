const { Op } = require('sequelize');
const db = require('../../models');

// ─────────────────────────────────────────────────────────
// POST /api/cluster/:clusterId/distributions
// Cluster Manager phân phối phim cho cụm
// ─────────────────────────────────────────────────────────
exports.distributeMovieToCluster = async (req, res) => {
  try {
    const { clusterId } = req.params;
    const { movie_id, valid_from, valid_to, max_screenings_per_day, revenue_share_pct } = req.body;

    // Kiểm tra phim tồn tại
    const movie = await db.Movie.findByPk(movie_id);
    if (!movie) return res.status(404).json({ success: false, message: 'Phim không tồn tại' });

    // Kiểm tra cụm tồn tại
    const cluster = await db.CinemaCluster.findByPk(clusterId);
    if (!cluster) return res.status(404).json({ success: false, message: 'Cụm rạp không tồn tại' });

    // Kiểm tra phim đã được phân phối cho cụm này chưa
    const existing = await db.MovieDistribution.findOne({
      where: {
        movie_id,
        cluster_id: clusterId,
        status: 'active',
        valid_to: { [Op.gte]: new Date() },
      },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Phim đã được phân phối cho cụm này và còn hiệu lực' });
    }

    const distribution = await db.MovieDistribution.create({
      movie_id,
      cluster_id: clusterId,
      distributed_by: req.user.id,
      valid_from: valid_from || new Date().toISOString().split('T')[0],
      valid_to,
      max_screenings_per_day: max_screenings_per_day || null,
      revenue_share_pct: revenue_share_pct || null,
      status: 'active',
    });

    return res.status(201).json({
      success: true,
      message: 'Phân phối phim thành công',
      data: distribution,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/cluster/:clusterId/distributions/:id/suspend
// Cluster Manager đình chỉ phim trong cụm
// Tự động hủy tất cả suất chiếu chưa bắt đầu
// ─────────────────────────────────────────────────────────
exports.suspendMovieInCluster = async (req, res) => {
  try {
    const { clusterId, id } = req.params;
    const { reason } = req.body;

    const distribution = await db.MovieDistribution.findOne({
      where: { id, cluster_id: clusterId, status: 'active' },
    });

    if (!distribution) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phân phối phim hoặc đã bị đình chỉ' });
    }

    // Đình chỉ phân phối
    await distribution.update({
      status: 'suspended',
      suspended_at: new Date(),
      suspended_by: req.user.id,
      suspend_reason: reason || 'Đình chỉ bởi quản lý cụm',
    });

    // Hủy tất cả suất chiếu chưa bắt đầu của phim này trong cụm
    const rooms = await db.Room.findAll({
      include: [{ model: db.Cinema, as: 'cinema', where: { cluster_id: clusterId }, attributes: [] }],
      attributes: ['id'],
    });
    const roomIds = rooms.map((r) => r.id);

    const cancelledScreenings = await db.Screening.update(
      {
        status: 'cancelled',
        cancelled_reason: `Phim bị đình chỉ: ${reason || 'Quyết định của quản lý cụm'}`,
      },
      {
        where: {
          movie_id: distribution.movie_id,
          room_id: { [Op.in]: roomIds },
          status: 'scheduled',
          start_time: { [Op.gt]: new Date() },
        },
      }
    );

    return res.json({
      success: true,
      message: 'Đã đình chỉ phim',
      data: {
        distribution_id: distribution.id,
        cancelled_screenings: cancelledScreenings[0] || 0,
        reason: reason || 'Đình chỉ bởi quản lý cụm',
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/cluster/:clusterId/distributions/:id/reactivate
// Cluster Manager kích hoạt lại phim đã đình chỉ
// ─────────────────────────────────────────────────────────
exports.reactivateDistribution = async (req, res) => {
  try {
    const { clusterId, id } = req.params;

    const distribution = await db.MovieDistribution.findOne({
      where: { id, cluster_id: clusterId, status: 'suspended' },
    });

    if (!distribution) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phân phối đã đình chỉ' });
    }

    await distribution.update({
      status: 'active',
      suspended_at: null,
      suspended_by: null,
      suspend_reason: null,
    });

    return res.json({ success: true, message: 'Đã kích hoạt lại phim', data: distribution });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/cluster/:clusterId/distributions
// Xem danh sách phim đã phân phối
// ─────────────────────────────────────────────────────────
exports.getClusterDistributions = async (req, res) => {
  try {
    const { clusterId } = req.params;
    const { status } = req.query;

    const where = { cluster_id: clusterId };
    if (status) where.status = status;

    const distributions = await db.MovieDistribution.findAll({
      where,
      include: [
        { model: db.Movie, as: 'movie', attributes: ['id', 'title', 'poster_url', 'duration_min', 'status', 'age_limit'] },
        { model: db.User, as: 'distributor', attributes: ['id', 'full_name'] },
      ],
      order: [['created_at', 'DESC']],
    });

    return res.json({ success: true, data: distributions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// PUT /api/cluster/:clusterId/distributions/:id
// Cluster Manager cập nhật distribution (max suất, ngày hết hạn)
// ─────────────────────────────────────────────────────────
exports.updateDistribution = async (req, res) => {
  try {
    const { clusterId, id } = req.params;
    const { max_screenings_per_day, valid_to, revenue_share_pct } = req.body;

    const distribution = await db.MovieDistribution.findOne({
      where: { id, cluster_id: clusterId },
    });

    if (!distribution) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phân phối phim' });
    }

    const updateData = {};
    if (max_screenings_per_day !== undefined) updateData.max_screenings_per_day = max_screenings_per_day;
    if (valid_to !== undefined) updateData.valid_to = valid_to;
    if (revenue_share_pct !== undefined) updateData.revenue_share_pct = revenue_share_pct;

    await distribution.update(updateData);

    return res.json({ success: true, message: 'Cập nhật thành công', data: distribution });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
