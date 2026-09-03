const { Op } = require('sequelize');
const { Movie, Review, MovieMedia, Screening, Room, Cinema, CinemaCluster, User, UserFavorite, MovieDistribution } = require('../../models');
const { getPagination, getPaginatedResponse } = require('../utils/pagination');
const { slugify } = require('../utils/slug');
const cloudinary = require('../config/cloudinary');

// ─── Helper: Xóa ảnh cũ trên Cloudinary ─────────────────────
// Lấy public_id từ URL Cloudinary để xóa ảnh khi cập nhật
const deleteCloudinaryImage = async (url) => {
  if (!url || !url.includes('cloudinary')) return;
  try {
    // VD URL: https://res.cloudinary.com/cloud/image/upload/v123/cinema/posters/abc.jpg
    // Cần lấy: cinema/posters/abc  (không kèm version, không kèm đuôi file)
    const parts = url.split('/');
    const uploadIndex = parts.indexOf('upload');
    if (uploadIndex === -1) return;
    // Bỏ qua phần version (vXXXXX) — nằm ngay sau "upload"
    const publicIdWithExt = parts.slice(uploadIndex + 2).join('/');
    const public_id = publicIdWithExt.replace(/\.[^/.]+$/, ''); // bỏ đuôi .jpg/.png...
    await cloudinary.uploader.destroy(public_id);
  } catch (e) {
    console.warn('[Cloudinary] Không thể xóa ảnh cũ:', e.message);
  }
};

// ─── Helper: Tự động đồng bộ trạng thái phim theo thời gian thực ─────
const syncMovieStatuses = async () => {
  try {
    const today = new Date().toISOString().split('T')[0];

    // 1. Phim 'coming_soon' mà release_date <= today và (end_date rỗng hoặc end_date >= today) -> chuyển sang 'now_showing'
    await Movie.update(
      { status: 'now_showing' },
      {
        where: {
          status: 'coming_soon',
          release_date: { [Op.lte]: today },
          [Op.or]: [
            { end_date: null },
            { end_date: { [Op.gte]: today } }
          ]
        }
      }
    );

    // 2. Phim có end_date < today mà status đang là 'now_showing' hoặc 'coming_soon' -> chuyển sang 'ended'
    await Movie.update(
      { status: 'ended' },
      {
        where: {
          status: { [Op.in]: ['now_showing', 'coming_soon'] },
          end_date: { [Op.lt]: today }
        }
      }
    );
  } catch (e) {
    console.warn('[MovieStatusSync] Không thể tự động đồng bộ trạng thái:', e.message);
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/movies
// Public: Danh sách phim, filter + search + phân trang
// ─────────────────────────────────────────────────────────
const getMovies = async (req, res, next) => {
  try {
    await syncMovieStatuses();

    const { status, genre, search, sort = 'release_date', city } = req.query;
    const { limit, offset, page } = getPagination(req.query);

    const where = {};

    // Filter theo trạng thái
    if (status) {
      where.status = status;
    } else {
      // Mặc định: ẩn phim hidden
      where.status = { [Op.ne]: 'hidden' };
    }

    // Filter theo thể loại
    if (genre) {
      where.genre = { [Op.like]: `%${genre}%` };
    }

    // Tìm kiếm theo tên phim, diễn viên, đạo diễn
    if (search) {
      where[Op.or] = [
        { title: { [Op.like]: `%${search}%` } },
        { title_en: { [Op.like]: `%${search}%` } },
        { actors: { [Op.like]: `%${search}%` } },
        { director: { [Op.like]: `%${search}%` } },
      ];
    }

    // Sort
    const orderMap = {
      release_date: [['release_date', 'DESC']],
      rating: [['avg_rating', 'DESC']],
      title: [['title', 'ASC']],
    };
    const order = orderMap[sort] || orderMap.release_date;

    // Nếu có city, tìm các movie_id được phân phối ở city đó
    if (city) {
      const distributions = await MovieDistribution.findAll({
        where: { status: 'active' },
        attributes: ['movie_id'],
        include: [{
          model: CinemaCluster,
          as: 'cluster',
          required: true,
          where: { city },
          attributes: []
        }]
      });
      const movieIds = distributions.map(d => d.movie_id);

      // Nếu không có phim nào, trả về rỗng ngay lập tức
      if (movieIds.length === 0) {
        return res.json({
          success: true,
          data: getPaginatedResponse([], 0, { page, limit }),
        });
      }

      where.id = { [Op.in]: movieIds };
    }

    const include = [
      {
        model: MovieDistribution,
        as: 'distributions',
        required: false,
        where: { status: 'active' },
        attributes: ['id', 'cluster_id', 'status', 'valid_from', 'valid_to', 'max_screenings_per_day'],
        include: [{
          model: CinemaCluster,
          as: 'cluster',
          attributes: ['id', 'name', 'city'],
        }],
      },
    ];

    const { count, rows } = await Movie.findAndCountAll({
      where,
      limit,
      offset,
      order,
      attributes: [
        'id', 'title', 'title_en', 'slug', 'genre', 'sub_genre', 'duration_min',
        'age_limit', 'poster_url', 'banner_url', 'trailer_url', 'imdb_rating', 'avg_rating',
        'review_count', 'status', 'release_date', 'end_date', 'director', 'actors', 'country', 'language', 'description'
      ],
      include,
      distinct: true,
    });

    res.json({
      success: true,
      data: getPaginatedResponse(rows, count, { page, limit }),
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/movies/:slug
// Public: Chi tiết phim + media + reviews
// ─────────────────────────────────────────────────────────
const getMovieBySlug = async (req, res, next) => {
  try {
    const movie = await Movie.findOne({
      where: { slug: req.params.slug, status: { [Op.ne]: 'hidden' } },
      include: [
        {
          model: MovieMedia,
          as: 'media',
          order: [['sort_order', 'ASC']],
        },
        {
          model: Review,
          as: 'reviews',
          where: { is_approved: true },
          required: false,
          limit: 10,
          order: [['created_at', 'DESC']],
          include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'full_name', 'avatar_url'],
          }],
        },
      ],
    });

    if (!movie) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    }

    // Kiểm tra user có yêu thích phim này không
    let isFavorited = false;
    if (req.user) {
      const fav = await UserFavorite.findOne({
        where: { user_id: req.user.id, movie_id: movie.id },
      });
      isFavorited = !!fav;
    }

    // Tính phân phối rating (1-5 sao)
    const ratingDistribution = await Review.findAll({
      where: { movie_id: movie.id, is_approved: true },
      attributes: [
        'rating',
        [require('sequelize').fn('COUNT', require('sequelize').col('rating')), 'count'],
      ],
      group: ['rating'],
      raw: true,
    });

    res.json({
      success: true,
      data: {
        movie,
        is_favorited: isFavorited,
        rating_distribution: ratingDistribution,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// GET /api/movies/:id/screenings
// Public: Suất chiếu của phim, filter theo ngày + cluster
// ─────────────────────────────────────────────────────────
const getMovieScreenings = async (req, res, next) => {
  try {
    const { date, cluster_id } = req.query;
    const movieId = req.params.id;

    // Validate phim tồn tại
    const movie = await Movie.findByPk(movieId);
    if (!movie) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    }

    // Tạo điều kiện lọc ngày
    const whereScreening = {
      movie_id: movieId,
      status: { [Op.in]: ['scheduled', 'ongoing'] },
      is_hidden: false,
    };

    if (date) {
      const targetDate = new Date(date);
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      whereScreening.start_time = {
        [Op.gte]: targetDate,
        [Op.lt]: nextDate,
      };
    } else {
      // Mặc định: chỉ lấy suất từ hôm nay
      whereScreening.start_time = { [Op.gte]: new Date() };
    }

    const whereCluster = cluster_id ? { id: cluster_id } : {};

    const screenings = await Screening.findAll({
      where: whereScreening,
      include: [{
        model: Room,
        as: 'room',
        attributes: ['id', 'name', 'type'],
        include: [{
          model: Cinema,
          as: 'cinema',
          include: [{
            model: CinemaCluster,
            as: 'cluster',
            where: whereCluster,
            attributes: ['id', 'name', 'slug', 'address', 'city'],
          }],
        }],
      }],
      order: [['start_time', 'ASC']],
    });

    // Group suất chiếu theo cụm rạp
    const grouped = screenings.reduce((acc, screening) => {
      const cluster = screening.room?.cinema?.cluster;
      if (!cluster) return acc;
      const clusterId = cluster.id;

      if (!acc[clusterId]) {
        acc[clusterId] = {
          cluster: {
            id: cluster.id,
            name: cluster.name,
            slug: cluster.slug,
            address: cluster.address,
            city: cluster.city,
          },
          screenings: [],
        };
      }

      acc[clusterId].screenings.push({
        id: screening.id,
        start_time: screening.start_time,
        end_time: screening.end_time,
        base_price: screening.base_price,
        room_name: screening.room?.name,
        room_type: screening.room?.type,
        cinema: screening.room?.cinema ? {
          id: screening.room.cinema.id,
          name: screening.room.cinema.name,
          address: screening.room.cinema.address,
          city: screening.room.cinema.city,
        } : null,
        is_last_minute_deal: screening.is_last_minute_deal,
        deal_price: screening.deal_price,
      });

      return acc;
    }, {});

    res.json({
      success: true,
      data: Object.values(grouped),
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/movies — [Admin only]
// Nhận file ảnh trực tiếp qua multipart/form-data
// Multer + Cloudinary xử lý upload, trả về path (URL) để lưu DB
// ─────────────────────────────────────────────────────────
const createMovie = async (req, res, next) => {
  try {
    const {
      title, title_en, genre, sub_genre, duration_min,
      description, director, actors, country, language,
      age_limit, trailer_url, imdb_rating, release_date, end_date,
    } = req.body;

    const today = new Date().toISOString().split('T')[0];

    if (release_date && end_date && end_date < release_date) {
      return res.status(400).json({
        success: false,
        message: 'Ngày kết thúc phải lớn hơn hoặc bằng Ngày khởi chiếu!',
      });
    }

    if (end_date && end_date < today) {
      return res.status(400).json({
        success: false,
        message: 'Không thể tạo phim có ngày kết thúc trong quá khứ!',
      });
    }

    // Tự động xác định trạng thái từ ngày khởi chiếu
    let calculatedStatus = 'coming_soon';
    if (release_date && release_date <= today) {
      calculatedStatus = 'now_showing';
    }

    // Lấy URL ảnh từ Cloudinary (sau khi multer đã xử lý upload)
    const poster_url = req.files?.poster?.[0]?.path || null;
    const banner_url = req.files?.banner?.[0]?.path || null;

    // Tạo slug từ tên phim + năm phát hành
    const year = release_date ? new Date(release_date).getFullYear() : new Date().getFullYear();
    let slug = slugify(`${title} ${year}`);

    // Đảm bảo slug unique
    const existingSlug = await Movie.findOne({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now()}`;
    }

    const movie = await Movie.create({
      title, title_en, slug, genre, sub_genre,
      duration_min: duration_min ? parseInt(duration_min) : null,
      description, director, actors, country, language,
      age_limit: age_limit ? parseInt(age_limit) : 0,
      trailer_url,
      poster_url,   // URL Cloudinary (hoặc null)
      banner_url,   // URL Cloudinary (hoặc null)
      imdb_rating: imdb_rating ? parseFloat(imdb_rating) : null,
      status: calculatedStatus,
      release_date: release_date || null,
      end_date: end_date || null,
    });

    res.status(201).json({
      success: true,
      message: 'Tạo phim thành công',
      data: { movie },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// PUT /api/admin/movies/:id — [Admin only]
// Nếu gửi file mới → upload lên Cloudinary, xóa ảnh cũ
// Nếu không gửi file → giữ nguyên ảnh cũ
// ─────────────────────────────────────────────────────────
const updateMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findByPk(req.params.id);
    if (!movie) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    }

    if (movie.status === 'ended') {
      return res.status(400).json({
        success: false,
        message: 'Phim đã kết thúc đợt chiếu, không thể chỉnh sửa!',
      });
    }

    const today = new Date().toISOString().split('T')[0];
    const newReleaseDate = req.body.release_date !== undefined ? req.body.release_date : movie.release_date;
    const newEndDate = req.body.end_date !== undefined ? req.body.end_date : movie.end_date;

    // Nếu phim đang chiếu -> không cho sửa ngày khởi chiếu
    if (movie.status === 'now_showing' && req.body.release_date && req.body.release_date !== movie.release_date) {
      return res.status(400).json({
        success: false,
        message: 'Phim đang chiếu không được phép thay đổi ngày khởi chiếu!',
      });
    }

    if (movie.status === 'coming_soon' && newReleaseDate && newReleaseDate <= today) {
      return res.status(400).json({
        success: false,
        message: 'Với phim "Sắp chiếu", Ngày khởi chiếu phải lớn hơn ngày hiện tại!',
      });
    }

    if (newReleaseDate && newEndDate && newEndDate < newReleaseDate) {
      return res.status(400).json({
        success: false,
        message: 'Ngày kết thúc phải lớn hơn hoặc bằng Ngày khởi chiếu!',
      });
    }

    const allowedFields = [
      'title', 'title_en', 'genre', 'sub_genre', 'duration_min',
      'description', 'director', 'actors', 'country', 'language',
      'age_limit', 'trailer_url', 'imdb_rating', 'end_date',
    ];

    // Chỉ cho cập nhật release_date nếu phim không phải là now_showing
    if (movie.status !== 'now_showing') {
      allowedFields.push('release_date');
    }

    const updateData = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    });

    // Tự động cập nhật trạng thái nếu phim không bị ẩn
    if (movie.status !== 'hidden') {
      if (newEndDate && newEndDate < today) {
        updateData.status = 'ended';
      } else if (newReleaseDate && newReleaseDate <= today) {
        updateData.status = 'now_showing';
      } else {
        updateData.status = 'coming_soon';
      }
    }

    // Xử lý poster mới
    if (req.files?.poster?.[0]) {
      await deleteCloudinaryImage(movie.poster_url); // Xóa poster cũ trên Cloudinary
      updateData.poster_url = req.files.poster[0].path;
    }

    // Xử lý banner mới
    if (req.files?.banner?.[0]) {
      await deleteCloudinaryImage(movie.banner_url); // Xóa banner cũ trên Cloudinary
      updateData.banner_url = req.files.banner[0].path;
    }

    await movie.update(updateData);

    res.json({
      success: true,
      message: 'Cập nhật thông tin phim thành công',
      data: { movie },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// PATCH /api/admin/movies/:id/toggle-hide — [Admin only]
// Ẩn / Bỏ ẩn phim an toàn
// ─────────────────────────────────────────────────────────
const toggleHideMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findByPk(req.params.id);
    if (!movie) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    }

    const today = new Date().toISOString().split('T')[0];

    if (movie.status === 'hidden') {
      // Bỏ ẩn -> tính lại trạng thái theo ngày tháng
      let restoredStatus = 'coming_soon';
      if (movie.end_date && movie.end_date < today) {
        restoredStatus = 'ended';
      } else if (movie.release_date && movie.release_date <= today) {
        restoredStatus = 'now_showing';
      }
      await movie.update({ status: restoredStatus });
      return res.json({
        success: true,
        message: `Đã bỏ ẩn phim "${movie.title}". Trạng thái: ${restoredStatus === 'now_showing' ? 'Đang chiếu' : restoredStatus === 'coming_soon' ? 'Sắp chiếu' : 'Đã kết thúc'}`,
        data: { movie }
      });
    } else {
      // Ẩn phim
      await movie.update({ status: 'hidden' });
      return res.json({
        success: true,
        message: `Đã ẩn phim "${movie.title}" khỏi hệ thống`,
        data: { movie }
      });
    }
  } catch (error) {
    next(error);
  }
};


// ─────────────────────────────────────────────────────────
// PATCH /api/admin/movies/:id/status — [Admin only]
// ─────────────────────────────────────────────────────────
const updateMovieStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['coming_soon', 'now_showing', 'ended', 'hidden'];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Status không hợp lệ. Chọn một trong: ${validStatuses.join(', ')}`,
      });
    }

    const movie = await Movie.findByPk(req.params.id);
    if (!movie) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    }

    await movie.update({ status });

    res.json({
      success: true,
      message: `Đã chuyển trạng thái phim thành "${status}"`,
      data: { movie },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/movies/:id/media — [Admin only]
// Upload nhiều ảnh thư viện cho phim (tối đa 10 ảnh/lần)
// ─────────────────────────────────────────────────────────
const addMovieMedia = async (req, res, next) => {
  try {
    const movie = await Movie.findByPk(req.params.id);
    if (!movie) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });
    }

    // req.files là mảng khi dùng .array()
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ success: false, message: 'Vui lòng chọn ít nhất 1 ảnh' });
    }

    const { media_type = 'image', is_primary = 'false' } = req.body;

    // Nếu set is_primary → bỏ flag cũ của media cùng loại
    if (is_primary === 'true') {
      await MovieMedia.update(
        { is_primary: false },
        { where: { movie_id: movie.id, media_type } }
      );
    }

    const mediaItems = req.files.map((file, index) => ({
      movie_id: movie.id,
      media_type,
      url: file.path,           // URL Cloudinary
      is_primary: index === 0 && is_primary === 'true',
      sort_order: index + 1,
    }));

    const created = await MovieMedia.bulkCreate(mediaItems);

    // Nếu là ảnh chính và media_type là poster → cập nhật poster_url trên bảng movies
    if (is_primary === 'true' && media_type === 'poster' && req.files[0]) {
      await movie.update({ poster_url: req.files[0].path });
    }
    // Nếu là ảnh chính và media_type là image → cập nhật banner_url
    if (is_primary === 'true' && media_type === 'image' && req.files[0]) {
      await movie.update({ banner_url: req.files[0].path });
    }

    res.status(201).json({
      success: true,
      message: `Đã thêm ${created.length} ảnh thành công`,
      data: { media: created },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/admin/movies/:id/media/:mediaId — [Admin only]
// Xóa ảnh thư viện + xóa trên Cloudinary
// ─────────────────────────────────────────────────────────
const deleteMovieMedia = async (req, res, next) => {
  try {
    const media = await MovieMedia.findOne({
      where: { id: req.params.mediaId, movie_id: req.params.id },
    });

    if (!media) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy media' });
    }

    // Xóa ảnh trên Cloudinary trước khi xóa record
    await deleteCloudinaryImage(media.url);
    await media.destroy();

    res.json({ success: true, message: 'Xóa media thành công' });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/movies/:id/favorite — Toggle yêu thích
// ─────────────────────────────────────────────────────────
const toggleFavorite = async (req, res, next) => {
  try {
    const movie = await Movie.findByPk(req.params.id);
    if (!movie) return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });

    const existing = await UserFavorite.findOne({
      where: { user_id: req.user.id, movie_id: movie.id },
    });

    if (existing) {
      await existing.destroy();
      return res.json({ success: true, message: 'Đã xóa khỏi danh sách yêu thích', is_favorited: false });
    }

    await UserFavorite.create({ user_id: req.user.id, movie_id: movie.id });
    res.json({ success: true, message: 'Đã thêm vào danh sách yêu thích', is_favorited: true });
  } catch (error) {
    next(error);
  }
};

const distributeMovie = async (req, res, next) => {
  try {
    const { cluster_id, valid_from, valid_to, max_screenings_per_day, revenue_share_pct } = req.body;
    const movie_id = req.params.id;

    const movie = await Movie.findByPk(movie_id);
    if (!movie) return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });

    const cluster = await CinemaCluster.findByPk(cluster_id);
    if (!cluster) return res.status(404).json({ success: false, message: 'Không tìm thấy cụm rạp' });

    const distribution = await MovieDistribution.create({
      movie_id,
      cluster_id,
      distributed_by: req.user.id,
      valid_from,
      valid_to,
      max_screenings_per_day,
      revenue_share_pct,
    });

    res.status(201).json({ success: true, message: 'Phân phối phim thành công', data: { distribution } });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// POST /api/admin/movies/:id/distribute-all — Phân phối phim cho tất cả / nhiều cụm
// ─────────────────────────────────────────────────────────
const distributeMovieToAll = async (req, res, next) => {
  try {
    const { cluster_ids, valid_from, valid_to, max_screenings_per_day = 10 } = req.body;
    const movieId = req.params.id;
    const movie = await Movie.findByPk(movieId);
    if (!movie) return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });

    let targetClusterIds = cluster_ids;
    if (!targetClusterIds || targetClusterIds.length === 0) {
      const clusters = await CinemaCluster.findAll({ attributes: ['id'] });
      targetClusterIds = clusters.map(c => c.id);
    }

    const distributions = [];
    const fromDate = valid_from || movie.release_date || new Date().toISOString().split('T')[0];
    const toDate = valid_to || movie.end_date || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    for (const cId of targetClusterIds) {
      const [dist, created] = await MovieDistribution.findOrCreate({
        where: { movie_id: movieId, cluster_id: cId },
        defaults: {
          movie_id: movieId,
          cluster_id: cId,
          distributed_by: req.user.id,
          valid_from: fromDate,
          valid_to: toDate,
          max_screenings_per_day,
          status: 'active',
        },
      });

      if (!created && dist.status !== 'active') {
        await dist.update({ status: 'active', valid_from: fromDate, valid_to: toDate });
      }

      distributions.push(dist);
    }

    res.json({
      success: true,
      message: `Đã phân phối phim cho ${distributions.length} cụm rạp thành công`,
      data: { count: distributions.length },
    });
  } catch (error) {
    next(error);
  }
};

// ─────────────────────────────────────────────────────────
// DELETE /api/admin/movies/:id — Xóa phim
// ─────────────────────────────────────────────────────────
const deleteMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findByPk(req.params.id);
    if (!movie) return res.status(404).json({ success: false, message: 'Không tìm thấy phim' });

    // Kiểm tra xem phim đã có suất chiếu chưa
    const activeScreenings = await Screening.count({ where: { movie_id: movie.id } });
    if (activeScreenings > 0) {
      return res.status(400).json({
        success: false,
        message: `Phim đã có ${activeScreenings} suất chiếu trong hệ thống. Vui lòng chuyển trạng thái sang "Đã kết thúc" hoặc "Ẩn" thay vì xóa!`,
      });
    }

    // Xóa liên kết phân phối
    await MovieDistribution.destroy({ where: { movie_id: movie.id } });
    await MovieMedia.destroy({ where: { movie_id: movie.id } });

    await deleteCloudinaryImage(movie.poster_url);
    await deleteCloudinaryImage(movie.banner_url);
    await movie.destroy();

    res.json({ success: true, message: 'Xóa phim thành công' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  syncMovieStatuses,
  getMovies,
  getMovieBySlug,
  getMovieScreenings,
  createMovie,
  updateMovie,
  updateMovieStatus,
  toggleHideMovie,
  addMovieMedia,
  deleteMovieMedia,
  toggleFavorite,
  distributeMovie,
  distributeMovieToAll,
  deleteMovie,
};