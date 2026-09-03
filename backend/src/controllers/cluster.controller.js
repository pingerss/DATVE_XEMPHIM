const { Op } = require('sequelize');
const db = require('../../models');

// ─── Helper: lấy cluster_id của cluster_manager hiện tại ──────────────
async function getManagerClusterId(userId) {
  const assignment = await db.ClusterManagerAssignment.findOne({
    where: { user_id: userId },
  });
  return assignment ? assignment.cluster_id : null;
}

// ═══════════════════════════════════════════════════════
// CINEMA (Rạp) MANAGEMENT
// ═══════════════════════════════════════════════════════

// GET /api/cluster/cinemas — Danh sách rạp thuộc cụm mình
exports.getCinemas = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const cinemas = await db.Cinema.findAll({
      where: { cluster_id: clusterId },
      include: [
        { model: db.Room, as: 'rooms', attributes: ['id', 'name', 'type', 'is_active'] },
        {
          model: db.CinemaManagerAssignment,
          as: 'managerAssignments',
          where: { is_active: true },
          required: false,
          include: [{ model: db.User, as: 'user', attributes: ['id', 'full_name', 'email', 'phone'] }]
        }
      ],
      order: [['created_at', 'DESC']],
    });

    return res.json({ success: true, data: cinemas });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/cluster/cinemas — Tạo rạp mới trong cụm
exports.createCinema = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const { name, address, district, city, hotline } = req.body;
    if (!name || !address || !district || !city) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc: name, address, district, city' });
    }

    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/gi, '-').replace(/(^-|-$)/g, '')}-${Date.now()}`;

    const cinema = await db.Cinema.create({
      cluster_id: clusterId,
      name, slug, address, district, city,
      hotline: hotline || null,
      is_active: true,
    });

    return res.status(201).json({ success: true, message: 'Tạo rạp thành công', data: cinema });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/cluster/cinemas/:id/status — Kích hoạt / Đình chỉ rạp
exports.toggleCinemaStatus = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const cinema = await db.Cinema.findOne({ where: { id: req.params.id, cluster_id: clusterId } });
    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy rạp' });

    cinema.is_active = !cinema.is_active;
    await cinema.save();

    return res.json({ success: true, message: `Rạp đã ${cinema.is_active ? 'kích hoạt' : 'đình chỉ'}`, data: cinema });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ═══════════════════════════════════════════════════════
// ROOM (Phòng chiếu) MANAGEMENT
// ═══════════════════════════════════════════════════════

// GET /api/cluster/cinemas/:cinemaId/rooms — Phòng chiếu của rạp
exports.getRooms = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    // Kiểm tra rạp thuộc cụm mình
    const cinema = await db.Cinema.findOne({ where: { id: req.params.cinemaId, cluster_id: clusterId } });
    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy rạp' });

    const rooms = await db.Room.findAll({
      where: { cinema_id: req.params.cinemaId },
      order: [['id', 'ASC']],
    });

    return res.json({ success: true, data: rooms });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/cluster/cinemas/:cinemaId/rooms — Tạo phòng chiếu mới
exports.createRoom = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const cinema = await db.Cinema.findOne({ where: { id: req.params.cinemaId, cluster_id: clusterId } });
    if (!cinema) return res.status(404).json({ success: false, message: 'Không tìm thấy rạp' });

    const { name, type, total_rows, total_cols, custom_seats } = req.body;
    if (!name || !total_rows || !total_cols) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin: name, total_rows, total_cols' });
    }

    const room = await db.Room.create({
      cinema_id: req.params.cinemaId,
      name, type: type || '2D',
      total_rows: parseInt(total_rows),
      total_cols: parseInt(total_cols),
      is_active: true,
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
        .filter(s => s.seat_type !== 'empty') // Lọc bỏ lối đi
        .map(s => ({
          room_id: room.id,
          row_label: s.row_label,
          col_number: s.col_number,
          seat_type: s.seat_type || 'standard',
          price_modifier: getPriceModifier(s.seat_type || 'standard'),
          status: 'available'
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
            price_modifier: getPriceModifier(seatType),
            status: 'available' 
          });
        }
      }
    }
    
    if (seats.length > 0) await db.Seat.bulkCreate(seats);

    // Cập nhật total_screens của cinema
    const roomCount = await db.Room.count({ where: { cinema_id: cinema.id, is_active: true } });
    await cinema.update({ total_screens: roomCount });

    return res.status(201).json({
      success: true,
      message: `Tạo phòng chiếu thành công (${seats.length} ghế)`,
      data: room,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ═══════════════════════════════════════════════════════
// CINEMA MANAGER MANAGEMENT — Cluster Manager tạo quản lý rạp
// ═══════════════════════════════════════════════════════

// POST /api/cluster/cinema-managers — Tạo tài khoản quản lý rạp
exports.createCinemaManagerForCinema = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const { email, phone, full_name, password, cinema_id } = req.body;
    if (!full_name || !password || !cinema_id) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin bắt buộc' });
    }

    // Kiểm tra rạp thuộc cụm mình
    const cinema = await db.Cinema.findOne({ where: { id: cinema_id, cluster_id: clusterId } });
    if (!cinema) return res.status(403).json({ success: false, message: 'Rạp này không thuộc cụm của bạn' });

    const bcrypt = require('bcryptjs');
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

    await db.CinemaManagerAssignment.create({
      user_id: user.id, cinema_id, is_active: true, assigned_by: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: `Tạo tài khoản Quản lý Rạp "${cinema.name}" thành công`,
      data: user.toPublicJSON(),
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ═══════════════════════════════════════════════════════
// DASHBOARD STATS
// ═══════════════════════════════════════════════════════
exports.getDashboard = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const today = new Date().toISOString().split('T')[0];

    const [cluster, totalCinemas, totalMovies, todaySnapshot] = await Promise.all([
      db.CinemaCluster.findByPk(clusterId, { attributes: ['id', 'name', 'city'] }),
      db.Cinema.count({ where: { cluster_id: clusterId, is_active: true } }),
      db.MovieDistribution.count({ where: { cluster_id: clusterId, status: 'active' } }),
      db.RevenueDailySnapshot.findAll({
        where: { cluster_id: clusterId, snapshot_date: today },
        attributes: [
          [db.sequelize.fn('SUM', db.sequelize.col('net_revenue')), 'revenue'],
          [db.sequelize.fn('SUM', db.sequelize.col('total_bookings')), 'bookings'],
        ],
      }),
    ]);

    return res.json({
      success: true,
      data: {
        cluster,
        total_cinemas: totalCinemas,
        total_movies: totalMovies,
        today_revenue: Number(todaySnapshot[0]?.dataValues?.revenue) || 0,
        today_bookings: Number(todaySnapshot[0]?.dataValues?.bookings) || 0,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ═══════════════════════════════════════════════════════
// MOVIE MANAGEMENT — Cluster Manager tạo phim mới
// ═══════════════════════════════════════════════════════

// POST /api/cluster/movies
exports.createMovie = async (req, res) => {
  try {
    const {
      title, title_en, genre, sub_genre, duration_min,
      description, director, actors, country, language,
      age_limit, trailer_url, imdb_rating, status, release_date, end_date,
    } = req.body;

    if (!title) return res.status(400).json({ success: false, message: 'Tên phim là bắt buộc' });
    if (!duration_min) return res.status(400).json({ success: false, message: 'Thời lượng phim là bắt buộc' });

    const poster_url = req.files?.poster?.[0]?.path || null;
    const banner_url = req.files?.banner?.[0]?.path || null;

    const year = release_date ? new Date(release_date).getFullYear() : new Date().getFullYear();
    const baseSlug = `${title} ${year}`.toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim();
    let slug = baseSlug;

    const existingMovieByTitle = await db.Movie.findOne({ 
      where: db.sequelize.where(db.sequelize.fn('LOWER', db.sequelize.col('title')), title.toLowerCase()) 
    });
    if (existingMovieByTitle) {
      return res.status(400).json({ success: false, message: 'Phim này đã tồn tại trong hệ thống. Vui lòng sử dụng tính năng "Phân phối phim có sẵn" để thêm phim vào cụm rạp của bạn.' });
    }

    const existingSlug = await db.Movie.findOne({ where: { slug } });
    if (existingSlug) slug = `${baseSlug}-${Date.now()}`;

    const movie = await db.Movie.create({
      title, title_en: title_en || title, slug, genre, sub_genre,
      duration_min: parseInt(duration_min),
      description, director, actors, country: country || 'Việt Nam',
      language: language || 'VI', age_limit: age_limit ? parseInt(age_limit) : 0,
      trailer_url, poster_url, banner_url,
      imdb_rating: imdb_rating ? parseFloat(imdb_rating) : null,
      status: status || 'coming_soon',
      release_date: release_date || null,
      end_date: end_date || null,
    });

    return res.status(201).json({ success: true, message: 'Tạo phim thành công', data: movie });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/cluster/movies/:id
exports.updateMovie = async (req, res) => {
  try {
    const movie = await db.Movie.findByPk(req.params.id);
    if (!movie) return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });

    const {
      title, title_en, genre, sub_genre, duration_min,
      description, director, actors, country, language,
      age_limit, trailer_url, imdb_rating, status, release_date, end_date,
    } = req.body;

    const updates = {};
    if (title) updates.title = title;
    if (title_en) updates.title_en = title_en;
    if (genre) updates.genre = genre;
    if (sub_genre) updates.sub_genre = sub_genre;
    if (duration_min) updates.duration_min = parseInt(duration_min);
    if (description) updates.description = description;
    if (director) updates.director = director;
    if (actors) updates.actors = actors;
    if (country) updates.country = country;
    if (language) updates.language = language;
    if (age_limit !== undefined) updates.age_limit = parseInt(age_limit);
    if (trailer_url !== undefined) updates.trailer_url = trailer_url;
    if (imdb_rating !== undefined) updates.imdb_rating = imdb_rating ? parseFloat(imdb_rating) : null;
    if (status) updates.status = status;
    if (release_date !== undefined) updates.release_date = release_date || null;
    if (end_date !== undefined) updates.end_date = end_date || null;

    if (req.files?.poster?.[0]?.path) updates.poster_url = req.files.poster[0].path;
    if (req.files?.banner?.[0]?.path) updates.banner_url = req.files.banner[0].path;

    await movie.update(updates);
    return res.json({ success: true, message: 'Cập nhật phim thành công', data: movie });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/cluster/movies/all — Lấy toàn bộ phim hệ thống kèm trạng thái của cụm mình
exports.getAllMovies = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const movies = await db.Movie.findAll({
      where: { status: { [Op.ne]: 'hidden' } },
      attributes: ['id', 'title', 'title_en', 'slug', 'poster_url', 'duration_min', 'genre', 'status', 'release_date', 'end_date'],
      include: [{
        model: db.MovieDistribution,
        as: 'distributions',
        where: { cluster_id: clusterId },
        required: false,
        include: [{ model: db.Cinema, as: 'cinema', attributes: ['id', 'name'] }]
      }],
      order: [['release_date', 'DESC'], ['title', 'ASC']],
    });

    const formattedMovies = movies.map(m => {
      const dists = m.distributions || [];
      const is_in_cluster = dists.some(d => d.status === 'active');
      const assigned_cinemas = dists.filter(d => d.cinema).map(d => ({ id: d.cinema.id, name: d.cinema.name, status: d.status }));
      return {
        id: m.id,
        title: m.title,
        title_en: m.title_en,
        slug: m.slug,
        poster_url: m.poster_url,
        duration_min: m.duration_min,
        genre: m.genre,
        status: m.status,
        release_date: m.release_date,
        end_date: m.end_date,
        is_in_cluster,
        distributions: dists,
        assigned_cinemas,
      };
    });

    return res.json({ success: true, data: formattedMovies });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};



// ═══════════════════════════════════════════════════════
// DISTRIBUTION — Cluster Manager phân phối phim
// ═══════════════════════════════════════════════════════

// GET /api/cluster/distributions
exports.getDistributions = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const { status } = req.query;
    const where = { cluster_id: clusterId };
    if (status) where.status = status;

    const distributions = await db.MovieDistribution.findAll({
      where,
      include: [
        { model: db.Movie, as: 'movie', attributes: ['id', 'title', 'slug', 'poster_url', 'duration_min', 'genre', 'status'] },
        { model: db.User, as: 'distributor', attributes: ['id', 'full_name'] },
        { model: db.Cinema, as: 'cinema', attributes: ['id', 'name'] },
      ],
      order: [['created_at', 'DESC']],
    });

    return res.json({ success: true, data: distributions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/cluster/distributions
exports.distributeMovie = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const { movie_id, valid_from, valid_to, max_screenings_per_day, revenue_share_pct, cinema_ids } = req.body;
    if (!movie_id || !valid_to) return res.status(400).json({ success: false, message: 'Thiếu thông tin: movie_id, valid_to' });
    if (!cinema_ids || !Array.isArray(cinema_ids) || cinema_ids.length === 0) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn ít nhất một rạp để phân phối' });
    }

    const movie = await db.Movie.findByPk(movie_id);
    if (!movie) return res.status(404).json({ success: false, message: 'Phim không tồn tại' });

    // Validate dates with movie's screening period
    const startDistribution = valid_from ? new Date(valid_from) : new Date();
    startDistribution.setHours(0, 0, 0, 0);
    const endDistribution = new Date(valid_to);
    endDistribution.setHours(0, 0, 0, 0);

    if (movie.release_date) {
      const releaseDate = new Date(movie.release_date);
      releaseDate.setHours(0, 0, 0, 0);
      if (startDistribution < releaseDate) {
        return res.status(400).json({ success: false, message: `Ngày bắt đầu phân phối không thể sớm hơn ngày công chiếu phim (${movie.release_date})` });
      }
    }
    if (movie.end_date) {
      const endDate = new Date(movie.end_date);
      endDate.setHours(0, 0, 0, 0);
      if (endDistribution > endDate) {
        return res.status(400).json({ success: false, message: `Ngày kết thúc phân phối không thể muộn hơn ngày kết thúc công chiếu phim (${movie.end_date})` });
      }
    }
    if (startDistribution > endDistribution) {
        return res.status(400).json({ success: false, message: 'Ngày bắt đầu phân phối không được lớn hơn ngày kết thúc' });
    }

    // Validate cinemas belong to cluster
    const cinemas = await db.Cinema.findAll({
      where: { id: { [Op.in]: cinema_ids }, cluster_id: clusterId }
    });
    if (cinemas.length !== cinema_ids.length) {
      return res.status(400).json({ success: false, message: 'Danh sách rạp chọn không hợp lệ hoặc không thuộc cụm rạp này' });
    }

    const createdDistributions = [];
    
    // Kiểm tra trùng lặp phân phối
    const existingDists = await db.MovieDistribution.findAll({
      where: {
        movie_id,
        cluster_id: clusterId,
        cinema_id: { [Op.in]: cinema_ids }
      },
      include: [{ model: db.Cinema, as: 'cinema', attributes: ['name'] }]
    });

    if (existingDists.length > 0) {
      const existingNames = existingDists.map(d => d.cinema?.name).join(', ');
      return res.status(400).json({ 
        success: false, 
        message: `Phim này đã được phân phối cho rạp: ${existingNames}. Vui lòng bỏ chọn các rạp này.` 
      });
    }

    for (const cinemaId of cinema_ids) {
      const distribution = await db.MovieDistribution.create({
        movie_id,
        cluster_id: clusterId,
        cinema_id: cinemaId,
        distributed_by: req.user.id,
        valid_from: valid_from || new Date().toISOString().split('T')[0],
        valid_to,
        max_screenings_per_day: max_screenings_per_day ? parseInt(max_screenings_per_day) : null,
        revenue_share_pct: revenue_share_pct ? parseFloat(revenue_share_pct) : null,
        status: 'active',
      });
      createdDistributions.push(distribution);
    }

    return res.status(201).json({
      success: true,
      message: `Phân phối phim "${movie.title}" thành công cho ${createdDistributions.length} rạp`,
      data: createdDistributions
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/cluster/distributions/:id
exports.updateDistribution = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const dist = await db.MovieDistribution.findOne({
      where: { id: req.params.id, cluster_id: clusterId },
      include: [{ model: db.Movie, as: 'movie' }]
    });

    if (!dist) return res.status(404).json({ success: false, message: 'Không tìm thấy phân phối' });

    const { valid_from, valid_to, max_screenings_per_day, revenue_share_pct } = req.body;
    const movie = dist.movie;

    const updates = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const currentValidFrom = new Date(dist.valid_from);
    currentValidFrom.setHours(0, 0, 0, 0);

    // Xử lý đổi ngày bắt đầu
    if (valid_from && valid_from !== dist.valid_from) {
      if (today >= currentValidFrom || movie.status === 'now_showing') {
        return res.status(400).json({ success: false, message: 'Không thể sửa ngày bắt đầu do phim đang chiếu hoặc đã qua ngày bắt đầu phân phối' });
      }
      
      const newValidFrom = new Date(valid_from);
      newValidFrom.setHours(0,0,0,0);
      if (movie.release_date) {
        const releaseDate = new Date(movie.release_date);
        releaseDate.setHours(0,0,0,0);
        if (newValidFrom < releaseDate) {
          return res.status(400).json({ success: false, message: `Ngày bắt đầu phân phối không thể sớm hơn ngày công chiếu phim (${movie.release_date})` });
        }
      }
      updates.valid_from = valid_from;
    }

    // Xử lý đổi ngày kết thúc
    if (valid_to && valid_to !== dist.valid_to) {
      const newValidTo = new Date(valid_to);
      newValidTo.setHours(0, 0, 0, 0);

      if (movie.end_date) {
        const endDate = new Date(movie.end_date);
        endDate.setHours(0,0,0,0);
        if (newValidTo > endDate) {
          return res.status(400).json({ success: false, message: `Ngày kết thúc phân phối không thể muộn hơn ngày kết thúc công chiếu phim (${movie.end_date})` });
        }
      }
      
      // Nếu rút ngắn thời gian phân phối, kiểm tra xem có vướng suất chiếu nào không
      const currentValidTo = new Date(dist.valid_to);
      currentValidTo.setHours(0, 0, 0, 0);
      if (newValidTo < currentValidTo) {
        // Kiểm tra các suất chiếu sau newValidTo
        const endOfDayNewValidTo = new Date(valid_to);
        endOfDayNewValidTo.setHours(23, 59, 59, 999);

        // Lấy tất cả room thuộc rạp này
        const rooms = await db.Room.findAll({ where: { cinema_id: dist.cinema_id }, attributes: ['id'] });
        const roomIds = rooms.map(r => r.id);

        if (roomIds.length > 0) {
            const conflictScreenings = await db.Screening.count({
                where: {
                    movie_id: dist.movie_id,
                    room_id: { [db.Sequelize.Op.in]: roomIds },
                    start_time: { [db.Sequelize.Op.gt]: endOfDayNewValidTo },
                    status: 'scheduled'
                }
            });

            if (conflictScreenings > 0) {
                return res.status(400).json({ success: false, message: `Không thể rút ngắn ngày kết thúc vì đang có ${conflictScreenings} suất chiếu đã được lên lịch sau ngày ${valid_to}` });
            }
        }
      }
      
      const checkStart = updates.valid_from ? new Date(updates.valid_from) : currentValidFrom;
      if (checkStart > newValidTo) {
         return res.status(400).json({ success: false, message: 'Ngày bắt đầu phân phối không được lớn hơn ngày kết thúc' });
      }

      updates.valid_to = valid_to;
    }

    if (max_screenings_per_day !== undefined) updates.max_screenings_per_day = max_screenings_per_day ? parseInt(max_screenings_per_day) : null;
    if (revenue_share_pct !== undefined) updates.revenue_share_pct = revenue_share_pct ? parseFloat(revenue_share_pct) : null;

    if (Object.keys(updates).length > 0) {
      await dist.update(updates);
    }

    return res.json({ success: true, message: 'Cập nhật phân phối thành công', data: dist });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};


// PATCH /api/cluster/distributions/:id/suspend
exports.suspendDistribution = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const dist = await db.MovieDistribution.findOne({ where: { id: req.params.id, cluster_id: clusterId, status: 'active' } });
    if (!dist) return res.status(404).json({ success: false, message: 'Không tìm thấy phân phối hoặc đã bị đình chỉ' });

    const { reason } = req.body;
    await dist.update({ status: 'suspended', suspended_at: new Date(), suspended_by: req.user.id, suspend_reason: reason || 'Đình chỉ bởi quản lý cụm' });

    // Hủy suất chiếu chưa bắt đầu và xử lý hoàn tiền
    const cinemas = await db.Cinema.findAll({ where: { cluster_id: clusterId }, attributes: ['id'] });
    const cinemaIds = cinemas.map(c => c.id);
    const rooms = await db.Room.findAll({ where: { cinema_id: { [Op.in]: cinemaIds } }, attributes: ['id'] });
    const roomIds = rooms.map(r => r.id);
    if (roomIds.length > 0) {
      const screeningsToCancel = await db.Screening.findAll({
        where: { movie_id: dist.movie_id, room_id: { [Op.in]: roomIds }, status: 'scheduled', start_time: { [Op.gt]: new Date() } }
      });

      if (screeningsToCancel.length > 0) {
        const t = await db.sequelize.transaction();
        try {
          for (const screening of screeningsToCancel) {
            // Lấy tất cả booking đã xác nhận của suất chiếu này
            const bookings = await db.Booking.findAll({
              where: { screening_id: screening.id, status: 'confirmed' },
              transaction: t,
            });

            for (const booking of bookings) {
              const member = await db.Member.findOne({ where: { user_id: booking.user_id }, transaction: t });
              if (member) {
                const pointsToAdd = parseInt(booking.final_amount);
                const newBalance = member.points + pointsToAdd;
                await member.update({ points: newBalance }, { transaction: t });
                
                if (db.PointTransaction) {
                  await db.PointTransaction.create({
                    user_id: booking.user_id, booking_id: booking.id,
                    points_delta: pointsToAdd, balance_after: newBalance,
                    reason: 'admin_adjust', note: `Hoàn tiền tự động do cụm rạp đình chỉ phim`,
                  }, { transaction: t });
                }
              }

              if (db.Notification) {
                await db.Notification.create({
                  user_id: booking.user_id, type: 'booking_cancelled',
                  title: 'Hủy suất chiếu & Hoàn tiền',
                  body: `Suất chiếu của bạn đã bị hủy do cụm rạp đình chỉ phim. Số tiền ${booking.final_amount}đ đã được hoàn thành ${booking.final_amount} điểm vào ví.`,
                }, { transaction: t });
              }

              await booking.update({ status: 'refunded', cancel_reason: 'Cụm rạp đình chỉ phim' }, { transaction: t });
              if (db.BookingSeat) await db.BookingSeat.update({ status: 'cancelled' }, { where: { booking_id: booking.id }, transaction: t });
              if (db.Ticket) await db.Ticket.update({ status: 'cancelled' }, { where: { booking_id: booking.id }, transaction: t });
            }

            await screening.update({ status: 'cancelled', is_hidden: true }, { transaction: t });
            
            // Xóa cache Redis
            const redis = require('../config/redis');
            await redis.del(`seat_status:${screening.id}`);
          }
          await t.commit();
        } catch (error) {
          await t.rollback();
          console.error("Lỗi khi hoàn tiền suất chiếu bị đình chỉ:", error);
          // Vẫn cho phép đình chỉ phim, nhưng throw lỗi để log
        }
      }
    }

    return res.json({ success: true, message: 'Đã đình chỉ phim và xử lý hoàn tiền cho các suất chưa chiếu' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/cluster/distributions/:id/reactivate
exports.reactivateDistribution = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const dist = await db.MovieDistribution.findOne({ where: { id: req.params.id, cluster_id: clusterId, status: 'suspended' } });
    if (!dist) return res.status(404).json({ success: false, message: 'Không tìm thấy phân phối đã đình chỉ' });

    await dist.update({ status: 'active', suspended_at: null, suspended_by: null, suspend_reason: null });
    return res.json({ success: true, message: 'Đã kích hoạt lại phim' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/cluster/revenue/report
exports.submitRevenueReport = async (req, res) => {
  try {
    const clusterId = await getManagerClusterId(req.user.id);
    if (!clusterId) return res.status(403).json({ success: false, message: 'Bạn chưa được gán vào cụm rạp nào' });

    const { period, total_revenue, report_data, title, content } = req.body;
    if (!period || !report_data) {
      return res.status(400).json({ success: false, message: 'Thiếu thông tin báo cáo' });
    }

    const reportTitle = title || `Báo cáo doanh thu ${period} - Cụm ${clusterId}`;

    const report = await db.ClusterRevenueReport.create({
      cluster_id: clusterId,
      reported_by: req.user.id,
      period,
      title: reportTitle,
      content,
      total_revenue: total_revenue || 0,
      report_data
    });

    // Notify investors
    const investors = await db.User.findAll({ where: { role: 'investor' } });
    const cluster = await db.CinemaCluster.findByPk(clusterId);
    if (investors.length > 0) {
      const notifications = investors.map(inv => ({
        user_id: inv.id,
        type: 'system',
        title: 'Báo cáo doanh thu mới',
        body: `Cụm rạp ${cluster?.name || 'ID ' + clusterId} vừa gửi báo cáo: "${reportTitle}"`,
        data: { report_id: report.id, cluster_id: clusterId }
      }));
      await db.Notification.bulkCreate(notifications);
    }

    return res.status(201).json({ success: true, message: 'Gửi báo cáo thành công', data: report });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
