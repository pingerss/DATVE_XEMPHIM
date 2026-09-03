const db = require('../../models');

// POST /api/promotions/verify
exports.verifyPromotion = async (req, res) => {
  try {
    const { code, booking_amount, movie_id, seats_count, screening_id, cinema_id } = req.body;
    const userId = req.user?.id || null;

    if (!code) return res.status(400).json({ success: false, message: 'Vui lòng nhập mã khuyến mãi' });

    const promotion = await db.Promotion.findOne({
      where: { code: code.toUpperCase(), is_active: true },
      include: [
        { model: db.PromotionCinema, as: 'promotionCinemas' },
        { model: db.CinemaCluster, as: 'cluster' }
      ]
    });

    if (!promotion) return res.status(404).json({ success: false, message: 'Mã khuyến mãi không tồn tại hoặc đã bị khóa' });

    // 1. Kiểm tra phân phối rạp chiếu: Mã PHẢI được phân phối cho ít nhất 1 rạp
    if (!promotion.promotionCinemas || promotion.promotionCinemas.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Mã giảm giá chưa được phân phối cho bất kỳ rạp chiếu nào'
      });
    }

    // 2. Xác định cinema_id và cluster_id của suất chiếu
    let targetCinemaId = cinema_id ? parseInt(cinema_id) : null;
    let targetClusterId = null;

    if (screening_id && !targetCinemaId) {
      const screening = await db.Screening.findByPk(screening_id, {
        include: [{
          model: db.Room,
          as: 'room',
          include: [{ model: db.Cinema, as: 'cinema' }]
        }]
      });
      if (screening?.room?.cinema) {
        targetCinemaId = screening.room.cinema.id;
        targetClusterId = screening.room.cinema.cluster_id;
      }
    } else if (targetCinemaId) {
      const cinema = await db.Cinema.findByPk(targetCinemaId);
      if (cinema) targetClusterId = cinema.cluster_id;
    }

    // 3. Nếu có targetCinemaId: Kiểm tra xem rạp chiếu có nằm trong danh sách rạp được phân phối không
    if (targetCinemaId) {
      const isCinemaAllowed = promotion.promotionCinemas.some(pc => pc.cinema_id === targetCinemaId);
      if (!isCinemaAllowed) {
        return res.status(400).json({
          success: false,
          message: 'Mã giảm giá không áp dụng cho rạp chiếu đang chọn'
        });
      }
    }

    // 4. Nếu promotion có cluster_id: Kiểm tra xem có khớp với cụm rạp của rạp chiếu không
    if (promotion.cluster_id && targetClusterId && promotion.cluster_id !== targetClusterId) {
      const clusterName = promotion.cluster?.name || 'cụm rạp được chỉ định';
      return res.status(400).json({
        success: false,
        message: `Mã giảm giá chỉ áp dụng tại ${clusterName}`
      });
    }

    // Kiểm tra nếu mã chỉ dành cho thành viên
    if (promotion.is_member_only) {
      if (!userId) {
        return res.status(400).json({ success: false, message: 'Mã khuyến mãi này chỉ áp dụng cho tài khoản thành viên (vui lòng đăng nhập)' });
      }
      const member = await db.Member.findOne({ where: { user_id: userId } });
      if (!member) {
        return res.status(400).json({ success: false, message: 'Mã khuyến mãi này chỉ áp dụng cho tài khoản thành viên (đã từng mua vé)' });
      }
    }

    // Kiểm tra thời hạn
    const now = new Date();
    if (now < new Date(promotion.valid_from) || now > new Date(promotion.valid_to)) {
      return res.status(400).json({ success: false, message: 'Mã khuyến mãi đã hết hạn sử dụng' });
    }

    // Kiểm tra lượt dùng tối đa
    if (promotion.max_uses && promotion.used_count >= promotion.max_uses) {
      return res.status(400).json({ success: false, message: 'Mã khuyến mãi đã hết lượt sử dụng' });
    }

    // Kiểm tra lượt dùng của user này
    if (userId) {
      const userUsageCount = await db.PromotionUsage.count({
        where: { promotion_id: promotion.id, user_id: userId }
      });
      if (promotion.max_uses_per_user && userUsageCount >= promotion.max_uses_per_user) {
        return res.status(400).json({ success: false, message: 'Bạn đã đạt giới hạn sử dụng mã này' });
      }
    }

    // Kiểm tra min_booking_amount
    const amountToCalc = parseFloat(booking_amount || 0);
    if (amountToCalc < parseFloat(promotion.min_booking_amount || 0)) {
      return res.status(400).json({ success: false, message: `Mã áp dụng cho đơn từ ${Number(promotion.min_booking_amount).toLocaleString()}đ` });
    }

    // Kiểm tra min_seats
    if (seats_count && parseInt(seats_count) < (promotion.min_seats || 1)) {
      return res.status(400).json({ success: false, message: `Mã áp dụng khi đặt tối thiểu ${promotion.min_seats} ghế` });
    }

    // Kiểm tra applicable_movie_id
    if (promotion.applicable_movie_id && movie_id && promotion.applicable_movie_id !== parseInt(movie_id)) {
      return res.status(400).json({ success: false, message: 'Mã này không áp dụng cho bộ phim đang chọn' });
    }

    // Tính toán discount
    let discount = 0;
    if (promotion.type === 'percent') {
      discount = (amountToCalc * parseFloat(promotion.value)) / 100;
      if (promotion.max_discount) {
        discount = Math.min(discount, parseFloat(promotion.max_discount));
      }
    } else if (promotion.type === 'fixed') {
      discount = parseFloat(promotion.value);
    }

    return res.json({
      success: true,
      data: {
        id: promotion.id,
        code: promotion.code,
        name: promotion.name,
        type: promotion.type,
        value: promotion.value,
        discount_amount: Math.round(discount)
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/promotions — Lấy tất cả mã khuyến mãi đang hoạt động theo Tỉnh/Cụm/Rạp
exports.getActivePromotions = async (req, res) => {
  try {
    const { Op } = require('sequelize');
    const { city, cluster_id, cinema_id } = req.query;
    const now = new Date();

    const where = {
      is_active: true,
      is_public: true,
      valid_from: { [Op.lte]: now },
      valid_to: { [Op.gte]: now }
    };

    // Nếu lọc theo cluster_id
    if (cluster_id) {
      where.cluster_id = cluster_id;
    } else if (city && city !== 'all') {
      // Tìm cluster thuộc city
      const clusters = await db.CinemaCluster.findAll({
        where: { city: { [Op.like]: `%${city.trim()}%` } },
        attributes: ['id']
      });
      const clusterIds = clusters.map(c => c.id);
      if (clusterIds.length > 0) {
        where.cluster_id = { [Op.in]: clusterIds };
      } else {
        return res.json({ success: true, data: [] });
      }
    }

    // Include Rạp áp dụng (BẮT BUỘC ĐÃ ĐƯỢC PHÂN PHỐI CHO ÍT NHẤT 1 RẠP)
    const cinemaInclude = {
      model: db.Cinema,
      as: 'cinemas',
      through: { attributes: [] },
      attributes: ['id', 'name', 'cluster_id'],
      required: true
    };

    if (cinema_id) {
      cinemaInclude.where = { id: cinema_id };
    }

    const promotions = await db.Promotion.findAll({
      where,
      include: [
        cinemaInclude,
        {
          model: db.CinemaCluster,
          as: 'cluster',
          attributes: ['id', 'name', 'city']
        },
        {
          model: db.Movie,
          as: 'applicableMovie',
          attributes: ['id', 'title']
        }
      ],
      order: [['valid_to', 'ASC']]
    });

    return res.json({ success: true, data: promotions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/cluster-manager/promotions — Lấy danh sách mã giảm giá của cụm rạp
exports.getClusterPromotions = async (req, res) => {
  try {
    const cmAssign = await db.ClusterManagerAssignment.findOne({ where: { user_id: req.user.id } });
    if (!cmAssign) return res.status(403).json({ success: false, message: 'Không tìm thấy thông tin quản lý cụm rạp' });

    const promotions = await db.Promotion.findAll({
      where: { cluster_id: cmAssign.cluster_id },
      include: [
        {
          model: db.Cinema,
          as: 'cinemas',
          through: { attributes: [] },
          attributes: ['id', 'name']
        }
      ],
      order: [['created_at', 'DESC']]
    });

    return res.json({ success: true, data: promotions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/cluster-manager/promotions — Tạo mã giảm giá mới cho cụm rạp
exports.createClusterPromotion = async (req, res) => {
  try {
    const cmAssign = await db.ClusterManagerAssignment.findOne({ where: { user_id: req.user.id } });
    if (!cmAssign) return res.status(403).json({ success: false, message: 'Không tìm thấy thông tin quản lý cụm rạp' });

    const { code, name, description, value, valid_from, valid_to, max_discount, min_booking_amount, is_public } = req.body;
    
    // Check code existence
    const existing = await db.Promotion.findOne({ where: { code: code.toUpperCase() } });
    if (existing) return res.status(400).json({ success: false, message: 'Mã giảm giá đã tồn tại' });

    const promotion = await db.Promotion.create({
      code: code.toUpperCase(),
      name,
      description,
      type: 'percent', // user requested percent only
      value,
      valid_from,
      valid_to,
      max_discount: max_discount || null,
      min_booking_amount: min_booking_amount || 0,
      cluster_id: cmAssign.cluster_id,
      is_active: true,
      is_public: is_public !== undefined ? is_public : true
    });

    return res.status(201).json({ success: true, message: 'Tạo mã giảm giá thành công', data: promotion });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/cluster-manager/promotions/:id/distribute — Phân phối mã giảm giá xuống các rạp
exports.distributePromotion = async (req, res) => {
  try {
    const { cinema_ids } = req.body; // Array of cinema ids
    const promotion_id = req.params.id;

    const cmAssign = await db.ClusterManagerAssignment.findOne({ where: { user_id: req.user.id } });
    if (!cmAssign) return res.status(403).json({ success: false, message: 'Không tìm thấy thông tin quản lý cụm rạp' });

    const promotion = await db.Promotion.findOne({ where: { id: promotion_id, cluster_id: cmAssign.cluster_id } });
    if (!promotion) return res.status(404).json({ success: false, message: 'Mã giảm giá không tồn tại hoặc không thuộc cụm rạp của bạn' });

    // Kiểm tra thời hạn: Nếu mã đã hết hạn thì không cho phân phối nữa
    const now = new Date();
    if (new Date(promotion.valid_to) < now) {
      return res.status(400).json({
        success: false,
        message: 'Mã giảm giá đã hết hạn sử dụng, không thể phân phối hoặc thay đổi rạp áp dụng'
      });
    }

    // Validate cinemas belong to cluster
    const validCinemas = await db.Cinema.findAll({
      where: { id: cinema_ids, cluster_id: cmAssign.cluster_id }
    });
    
    const validCinemaIds = validCinemas.map(c => c.id);

    // Xóa các phân phối cũ và tạo mới
    const t = await db.sequelize.transaction();
    try {
      await db.PromotionCinema.destroy({ where: { promotion_id }, transaction: t });
      
      const newLinks = validCinemaIds.map(cId => ({ promotion_id, cinema_id: cId }));
      if (newLinks.length > 0) {
        await db.PromotionCinema.bulkCreate(newLinks, { transaction: t });
      }
      
      await t.commit();
      return res.json({ success: true, message: 'Phân phối mã giảm giá thành công' });
    } catch (err) {
      await t.rollback();
      throw err;
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
