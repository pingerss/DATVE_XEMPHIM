const { Op } = require('sequelize');
const db = require('../../models');
const bcrypt = require('bcryptjs');

// ─────────────────────────────────────────────────────────
// GET /api/admin/users — Dev only
// ─────────────────────────────────────────────────────────
exports.getUsers = async (req, res) => {
  try {
    const { page, limit, role, search, is_active } = req.query;

    const where = {};
    if (role && role !== 'all') where.role = role;
    if (is_active !== undefined && is_active !== 'all') where.is_active = is_active === 'true';
    if (search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { phone: { [Op.like]: `%${search}%` } },
      ];
    }

    const queryOptions = {
      where,
      attributes: { exclude: ['password_hash'] },
      order: [['created_at', 'DESC']],
      include: [
        {
          model: db.Member,
          as: 'member',
          required: false,
          attributes: ['id', 'tier', 'points', 'total_spent'],
        },
        {
          model: db.ClusterManagerAssignment,
          as: 'clusterAssignments',
          required: false,
          include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['id', 'name'] }],
        },
        {
          model: db.CinemaManagerAssignment,
          as: 'cinemaManagerAssignments',
          required: false,
          where: { is_active: true },
          include: [{
            model: db.Cinema,
            as: 'cinema',
            attributes: ['id', 'name'],
            include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['id', 'name'] }],
          }],
        },
        {
          model: db.StaffAssignment,
          as: 'staffAssignments',
          required: false,
          where: { is_active: true },
          include: [
            {
              model: db.Cinema,
              as: 'cinema',
              attributes: ['id', 'name'],
              include: [{ model: db.CinemaCluster, as: 'cluster', attributes: ['id', 'name'] }],
            },
          ],
        },
      ],
    };

    if (limit && limit !== 'all') {
      const parsedLimit = parseInt(limit);
      const parsedPage = parseInt(page) || 1;
      queryOptions.limit = parsedLimit;
      queryOptions.offset = (parsedPage - 1) * parsedLimit;
    }

    const { rows, count } = await db.User.findAndCountAll(queryOptions);

    return res.json({
      success: true,
      data: rows,
      pagination: { total: count, page: page ? +page : 1, limit: limit ? (limit === 'all' ? count : +limit) : count },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/admin/users/:id/role — Dev only
// ─────────────────────────────────────────────────────────
exports.changeUserRole = async (req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Không thể thay đổi role tùy tiện. Vui lòng tạo tài khoản mới với vai trò và đơn vị phân công tương ứng để đảm bảo toàn vẹn dữ liệu hệ thống.',
  });
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/users/create-staff — Dev only
// Tạo tài khoản cho staff / cinema_manager / cluster_manager / investor / customer / dev
// ─────────────────────────────────────────────────────────
exports.createStaffAccount = async (req, res) => {
  try {
    let { email, phone, full_name, password, role, cluster_id, cinema_id } = req.body;

    const validRoles = ['dev', 'investor', 'cluster_manager', 'cinema_manager', 'cinema_staff', 'customer'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: `Role không hợp lệ. Chấp nhận: ${validRoles.join(', ')}` });
    }

    // Kiểm tra trùng email/phone
    const existing = await db.User.findOne({
      where: {
        [Op.or]: [
          ...(email ? [{ email }] : []),
          ...(phone ? [{ phone }] : []),
        ],
      },
    });
    if (existing) {
      return res.status(409).json({ success: false, message: 'Email hoặc SĐT đã tồn tại' });
    }

    const user = await db.User.create({
      email,
      phone,
      full_name,
      password_hash: password,
      role,
      is_verified: true,
      is_active: true,
    });

    // Nếu là cluster_manager, cinema_manager hoặc cinema_staff, gán vào cụm/rạp
    if (role === 'cluster_manager' && cluster_id) {
      await db.ClusterManagerAssignment.create({
        user_id: user.id,
        cluster_id,
      });
    } else if (role === 'cinema_manager' && cinema_id) {
      await db.CinemaManagerAssignment.create({
        user_id: user.id,
        cinema_id,
        is_active: true,
      });
    } else if (role === 'cinema_staff' && (cinema_id || cluster_id)) {
      if (cinema_id && !cluster_id) {
        const cin = await db.Cinema.findByPk(cinema_id);
        if (cin) cluster_id = cin.cluster_id;
      }
      await db.StaffAssignment.create({
        user_id: user.id,
        cinema_id: cinema_id || null,
        cluster_id: cluster_id || null,
        assigned_by: req.user.id,
        is_active: true,
      });
    } else if (role === 'customer' && db.Member) {
      await db.Member.create({
        user_id: user.id,
        tier: 'silver',
        points: 0,
        total_spent: 0,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Tạo tài khoản thành công',
      data: user.toPublicJSON(),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/users/:id/assign-cluster — Dev only
// Gán user vào cụm rạp
// ─────────────────────────────────────────────────────────
exports.assignToCluster = async (req, res) => {
  try {
    const { cluster_id } = req.body;
    const userId = req.params.id;

    const user = await db.User.findByPk(userId);
    if (!user) return res.status(404).json({ success: false, message: 'User không tồn tại' });

    const cluster = await db.CinemaCluster.findByPk(cluster_id);
    if (!cluster) return res.status(404).json({ success: false, message: 'Cụm rạp không tồn tại' });

    if (user.role === 'cluster_manager') {
      const existing = await db.ClusterManagerAssignment.findOne({
        where: { user_id: userId, cluster_id },
      });
      if (existing) return res.status(409).json({ success: false, message: 'Đã được gán vào cụm này' });

      await db.ClusterManagerAssignment.create({ user_id: userId, cluster_id });
    } else if (user.role === 'cinema_staff') {
      const existing = await db.StaffAssignment.findOne({
        where: { user_id: userId, cluster_id, is_active: true },
      });
      if (existing) return res.status(409).json({ success: false, message: 'Đã được gán vào rạp này' });

      await db.StaffAssignment.create({
        user_id: userId,
        cluster_id,
        assigned_by: req.user.id,
      });
    } else {
      return res.status(400).json({ success: false, message: 'Chỉ gán cluster_manager hoặc cinema_staff vào cụm' });
    }

    return res.json({
      success: true,
      message: `Đã gán ${user.full_name} vào ${cluster.name}`,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/admin/users/:id/status — Dev only
// Kích hoạt / vô hiệu hóa user
// ─────────────────────────────────────────────────────────
exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await db.User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User không tồn tại' });

    if (user.id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Không thể vô hiệu hóa chính mình' });
    }

    user.is_active = !user.is_active;
    await user.save();

    return res.json({
      success: true,
      message: `${user.full_name} đã được ${user.is_active ? 'kích hoạt' : 'vô hiệu hóa'}`,
      data: user.toPublicJSON(),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/admin/stats — Dev, Investor
// Thống kê tổng quan hệ thống
// ─────────────────────────────────────────────────────────
exports.getSystemStats = async (req, res) => {
  try {
    const [totalUsers, totalClusters, totalMovies, totalBookings, totalRevenue] = await Promise.all([
      db.User.count({ where: { is_active: true } }),
      db.CinemaCluster.count({ where: { is_active: true } }),
      db.Movie.count(),
      db.Booking.count({ where: { status: 'confirmed' } }),
      db.Payment.sum('amount', { where: { status: 'success' } }),
    ]);

    return res.json({
      success: true,
      data: {
        total_users: totalUsers,
        total_clusters: totalClusters,
        total_movies: totalMovies,
        total_bookings: totalBookings,
        total_revenue: totalRevenue || 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/cinema-managers — Cluster Manager
// Cluster Manager tạo tài khoản cinema_manager cho cụm mình
// ─────────────────────────────────────────────────────────
exports.createCinemaManager = async (req, res) => {
  try {
    const { email, phone, full_name, password, cluster_id } = req.body;

    if (!full_name || !password) {
      return res.status(400).json({ success: false, message: 'Thiếu full_name hoặc password' });
    }

    // Cluster Manager chỉ được tạo cho cụm mình
    if (req.user.role === 'cluster_manager') {
      const myAssignment = await db.ClusterManagerAssignment.findOne({
        where: { user_id: req.user.id, cluster_id },
      });
      if (!myAssignment) {
        return res.status(403).json({ success: false, message: 'Bạn không quản lý cụm rạp này' });
      }
    }

    const existing = await db.User.findOne({
      where: { [Op.or]: [...(email ? [{ email }] : []), ...(phone ? [{ phone }] : [])] },
    });
    if (existing) return res.status(409).json({ success: false, message: 'Email hoặc SĐT đã tồn tại' });

    const user = await db.User.create({
      email, phone, full_name,
      password_hash: password,
      role: 'cinema_manager',
      is_verified: true,
      is_active: true,
    });

    if (cluster_id) {
      await db.CinemaManagerAssignment.create({
        user_id: user.id, cluster_id, is_active: true, assigned_by: req.user.id,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Tạo tài khoản Quản lý Rạp thành công',
      data: user.toPublicJSON(),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

