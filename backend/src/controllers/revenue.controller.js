const { Op, fn, col, literal } = require('sequelize');
const db = require('../../models');

// ─────────────────────────────────────────────────────────
// Helper: xây dựng bộ lọc thời gian theo period
// period: today | week | month | quarter | year | all | custom
// ─────────────────────────────────────────────────────────
function buildDateFilter(period, from, to) {
  if (from && to) return { [Op.between]: [from, to] };
  if (from && !to) return { [Op.gte]: from };
  if (!from && to) return { [Op.lte]: to };
  if (!period || period === 'all') return undefined;

  const now = new Date();
  let startDate;

  switch (period) {
    case 'today':
      startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'week': {
      const day = now.getDay() || 7; // Mon=1..Sun=7
      startDate = new Date(now);
      startDate.setDate(now.getDate() - day + 1);
      startDate.setHours(0, 0, 0, 0);
      break;
    }
    case 'month':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    case 'quarter': {
      const quarter = Math.floor(now.getMonth() / 3);
      startDate = new Date(now.getFullYear(), quarter * 3, 1);
      break;
    }
    case 'year':
      startDate = new Date(now.getFullYear(), 0, 1);
      break;
    default:
      return undefined;
  }

  return { [Op.gte]: startDate.toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }) };
}

async function syncRevenueSnapshots() {
  try {
    const bookings = await db.Booking.findAll({
      where: { status: 'confirmed' },
      include: [
        {
          model: db.Screening,
          as: 'screening',
          include: [
            {
              model: db.Room,
              as: 'room',
              include: [{ model: db.Cinema, as: 'cinema' }]
            }
          ]
        }
      ]
    });

    const groups = {};
    for (const b of bookings) {
      if (!b.screening || !b.screening.room || !b.screening.room.cinema) continue;
      
      const cinema = b.screening.room.cinema;
      const clusterId = cinema.cluster_id;
      const cinemaId = cinema.id;
      const movieId = b.screening.movie_id;
      
      const dateStr = new Date(b.booked_at).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
      
      const key = `${dateStr}_${clusterId}_${cinemaId}_${movieId}`;
      if (!groups[key]) {
        groups[key] = {
          snapshot_date: dateStr,
          cluster_id: clusterId,
          cinema_id: cinemaId,
          movie_id: movieId,
          total_bookings: 0,
          total_tickets: 0,
          ticket_revenue: 0,
          fnb_revenue: 0,
          discount_total: 0,
          net_revenue: 0
        };
      }
      
      const g = groups[key];
      g.total_bookings += 1;
      g.total_tickets += Number(b.seats_count || 0);
      g.ticket_revenue += Number(b.tickets_amount || 0);
      g.fnb_revenue += Number(b.fnb_amount || 0);
      g.discount_total += Number(b.discount_amount || 0);
      g.net_revenue += Number(b.final_amount || 0);
    }

    const records = Object.values(groups);

    await db.sequelize.transaction(async (t) => {
      await db.RevenueDailySnapshot.destroy({ where: {}, transaction: t });
      if (records.length > 0) {
        await db.RevenueDailySnapshot.bulkCreate(records, { transaction: t });
      }
    });
  } catch (err) {
    console.error('Error syncing revenue snapshots:', err);
  }
}

// ─────────────────────────────────────────────────────────
// GET /api/admin/revenue/system — Dev, Investor
// Doanh thu toàn hệ thống với filter theo period
// ─────────────────────────────────────────────────────────
exports.getSystemRevenue = async (req, res) => {
  try {
    await syncRevenueSnapshots();
    const { from, to, period = 'month' } = req.query;

    const dateFilter = buildDateFilter(period, from, to);
    const where = {};
    if (dateFilter) where.snapshot_date = dateFilter;

    // Tổng doanh thu toàn hệ thống
    const [totalRevenue, dailyRevenue, revenueByCluster, topMovies] = await Promise.all([
      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          [fn('SUM', col('total_bookings')), 'total_bookings'],
          [fn('SUM', col('total_tickets')), 'total_tickets'],
          [fn('SUM', col('ticket_revenue')), 'ticket_revenue'],
          [fn('SUM', col('fnb_revenue')), 'fnb_revenue'],
          [fn('SUM', col('discount_total')), 'discount_total'],
          [fn('SUM', col('net_revenue')), 'net_revenue'],
        ],
      }),

      // Doanh thu theo ngày
      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          'snapshot_date',
          [fn('SUM', col('net_revenue')), 'revenue'],
          [fn('SUM', col('total_tickets')), 'tickets'],
          [fn('SUM', col('total_bookings')), 'bookings'],
        ],
        group: ['snapshot_date'],
        order: [['snapshot_date', 'ASC']],
      }),

      // Doanh thu theo cụm rạp
      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          'cluster_id',
          [fn('SUM', col('net_revenue')), 'revenue'],
          [fn('SUM', col('total_tickets')), 'tickets'],
          [fn('SUM', col('total_bookings')), 'bookings'],
        ],
        include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['name'] }],
        group: ['cluster_id'],
        order: [[literal('revenue'), 'DESC']],
      }),

      // Top phim
      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          'movie_id',
          [fn('SUM', col('net_revenue')), 'revenue'],
          [fn('SUM', col('total_tickets')), 'tickets'],
        ],
        include: [{ model: db.Movie, as: 'movie', attributes: ['title', 'poster_url'] }],
        group: ['movie_id'],
        order: [[literal('revenue'), 'DESC']],
        limit: 10,
      }),
    ]);

    return res.json({
      success: true,
      data: {
        period,
        summary: totalRevenue[0] || {},
        daily: dailyRevenue,
        by_cluster: revenueByCluster,
        top_movies: topMovies,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/admin/revenue/clusters/:id — Dev, Investor, Cluster Manager (cụm mình)
// ─────────────────────────────────────────────────────────
exports.getClusterRevenue = async (req, res) => {
  try {
    await syncRevenueSnapshots();
    const clusterId = req.params.id;
    const { from, to, period = 'month' } = req.query;

    // Cluster Manager chỉ xem được cụm mình
    if (req.user.role === 'cluster_manager') {
      const assignment = await db.ClusterManagerAssignment.findOne({
        where: { user_id: req.user.id, cluster_id: clusterId },
      });
      if (!assignment) return res.status(403).json({ success: false, message: 'Bạn không quản lý cụm rạp này' });
    }

    const dateFilter = buildDateFilter(period, from, to);
    const where = { cluster_id: clusterId };
    if (dateFilter) where.snapshot_date = dateFilter;

    const [summary, daily, byMovie, cluster] = await Promise.all([
      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          [fn('SUM', col('total_bookings')), 'total_bookings'],
          [fn('SUM', col('total_tickets')), 'total_tickets'],
          [fn('SUM', col('ticket_revenue')), 'ticket_revenue'],
          [fn('SUM', col('fnb_revenue')), 'fnb_revenue'],
          [fn('SUM', col('net_revenue')), 'net_revenue'],
        ],
      }),

      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          'snapshot_date',
          [fn('SUM', col('net_revenue')), 'revenue'],
          [fn('SUM', col('total_tickets')), 'tickets'],
        ],
        group: ['snapshot_date'],
        order: [['snapshot_date', 'ASC']],
      }),

      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          'movie_id',
          [fn('SUM', col('net_revenue')), 'revenue'],
          [fn('SUM', col('total_tickets')), 'tickets'],
        ],
        include: [{ model: db.Movie, as: 'movie', attributes: ['title', 'poster_url'] }],
        group: ['movie_id'],
        order: [[literal('revenue'), 'DESC']],
      }),

      db.CinemaCluster.findByPk(clusterId, { attributes: ['id', 'name'] }),
    ]);

    return res.json({ success: true, data: { cluster, period, summary: summary[0] || {}, daily, by_movie: byMovie } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/admin/revenue/movies — Dev, Investor
// Doanh thu theo từng phim với filter period
// ─────────────────────────────────────────────────────────
exports.getMovieRevenue = async (req, res) => {
  try {
    await syncRevenueSnapshots();
    const { from, to, period = 'month' } = req.query;
    const dateFilter = buildDateFilter(period, from, to);
    const where = {};
    if (dateFilter) where.snapshot_date = dateFilter;

    const byMovie = await db.RevenueDailySnapshot.findAll({
      where,
      attributes: [
        'movie_id',
        [fn('SUM', col('net_revenue')), 'revenue'],
        [fn('SUM', col('total_tickets')), 'tickets'],
        [fn('SUM', col('total_bookings')), 'bookings'],
      ],
      include: [{ model: db.Movie, as: 'movie', attributes: ['id', 'title', 'poster_url', 'genre', 'status'] }],
      group: ['movie_id'],
      order: [[literal('revenue'), 'DESC']],
    });

    return res.json({ success: true, data: { period, by_movie: byMovie } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/admin/revenue/cinemas/:id — Dev, Investor, Cluster Manager
// Doanh thu theo từng rạp (cinema)
// ─────────────────────────────────────────────────────────
exports.getCinemaRevenue = async (req, res) => {
  try {
    await syncRevenueSnapshots();
    const { from, to, period = 'month' } = req.query;
    const cinemaId = req.params.id;

    // Kiểm tra cluster_manager chỉ xem rạp thuộc cụm mình
    if (req.user.role === 'cluster_manager') {
      const cinema = await db.Cinema.findByPk(cinemaId, {
        include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['id'] }],
      });
      if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy rạp' });

      const assignment = await db.ClusterManagerAssignment.findOne({
        where: { user_id: req.user.id, cluster_id: cinema.cluster_id },
      });
      if (!assignment) return res.status(403).json({ success: false, message: 'Bạn không quản lý cụm chứa rạp này' });
    }

    // Kiểm tra cinema_manager chỉ xem rạp của mình
    if (req.user.role === 'cinema_manager') {
      const assignment = await db.CinemaManagerAssignment.findOne({
        where: { user_id: req.user.id, cinema_id: cinemaId },
      });
      if (!assignment) return res.status(403).json({ success: false, message: 'Bạn không quản lý rạp này' });
    }

    const dateFilter = buildDateFilter(period, from, to);
    const where = { cinema_id: cinemaId };
    if (dateFilter) where.snapshot_date = dateFilter;

    const [summary, daily, byMovie, cinema] = await Promise.all([
      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          [fn('SUM', col('total_bookings')), 'total_bookings'],
          [fn('SUM', col('total_tickets')), 'total_tickets'],
          [fn('SUM', col('net_revenue')), 'net_revenue'],
        ],
      }),
      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          'snapshot_date',
          [fn('SUM', col('net_revenue')), 'revenue'],
          [fn('SUM', col('total_tickets')), 'tickets'],
        ],
        group: ['snapshot_date'],
        order: [['snapshot_date', 'ASC']],
      }),
      db.RevenueDailySnapshot.findAll({
        where,
        attributes: [
          'movie_id',
          [fn('SUM', col('net_revenue')), 'revenue'],
          [fn('SUM', col('total_tickets')), 'tickets'],
        ],
        include: [{ model: db.Movie, as: 'movie', attributes: ['title', 'poster_url'] }],
        group: ['movie_id'],
        order: [[literal('revenue'), 'DESC']],
      }),
      db.Cinema.findByPk(cinemaId, { attributes: ['id', 'name', 'city'] }),
    ]);

    return res.json({ success: true, data: { cinema, period, summary: summary[0] || {}, daily, by_movie: byMovie } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
async function ensureReportColumns() {
  try {
    const queryInterface = db.sequelize.getQueryInterface();
    const tableInfo = await queryInterface.describeTable('cluster_revenue_reports');
    if (!tableInfo.is_read) {
      await queryInterface.addColumn('cluster_revenue_reports', 'is_read', {
        type: db.Sequelize.BOOLEAN,
        defaultValue: false,
        allowNull: false
      });
    }
    if (!tableInfo.read_at) {
      await queryInterface.addColumn('cluster_revenue_reports', 'read_at', {
        type: db.Sequelize.DATE,
        allowNull: true
      });
    }
  } catch (err) {
    // Ignore if columns exist
  }
}

exports.getRevenueReports = async (req, res) => {
  try {
    await ensureReportColumns();
    const { period, from, to } = req.query; // optional filter
    const where = {};
    if (period && period !== 'all') where.period = period;
    if (from && to) {
      where.created_at = { [Op.between]: [new Date(from), new Date(to + ' 23:59:59')] };
    } else if (from) {
      where.created_at = { [Op.gte]: new Date(from) };
    } else if (to) {
      where.created_at = { [Op.lte]: new Date(to + ' 23:59:59') };
    }

    const reports = await db.ClusterRevenueReport.findAll({
      where,
      include: [
        { model: db.CinemaCluster, as: 'cluster', attributes: ['id', 'name'] },
        { model: db.User, as: 'reporter', attributes: ['id', 'full_name', 'email'] }
      ],
      order: [['created_at', 'DESC']]
    });

    return res.json({ success: true, data: reports });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/admin/revenue/reports/:id/read — Đánh dấu báo cáo đã đọc
exports.markReportAsRead = async (req, res) => {
  try {
    await ensureReportColumns();
    const report = await db.ClusterRevenueReport.findByPk(req.params.id);
    if (!report) return res.status(404).json({ success: false, message: 'Không tìm thấy báo cáo' });

    if (!report.is_read) {
      await report.update({
        is_read: true,
        read_at: new Date()
      });
    }

    return res.json({ success: true, message: 'Đã đánh dấu đã đọc', data: report });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
