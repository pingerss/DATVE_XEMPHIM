const express = require('express');
const router = express.Router();
const movieController = require('../controllers/movie.controller');
const bannerController = require('../controllers/banner.controller');
const reviewController = require('../controllers/review.controller');
const { authenticate, authenticateOptional } = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');
const upload = require('../middlewares/upload');

// ─── Public Movie Routes ──────────────────────────────────
router.get('/movies', movieController.getMovies);
router.get('/movies/:slug', authenticateOptional, movieController.getMovieBySlug);
router.get('/movies/:id/screenings', movieController.getMovieScreenings);

// ─── Authenticated Movie Routes ───────────────────────────
router.post('/movies/:id/favorite', authenticate, movieController.toggleFavorite);
router.post('/movies/:id/reviews', authenticate, reviewController.createReview);

// ─── Dev — Quản lý phim ──────────────────────────────────
// Tạo phim + upload poster & banner cùng lúc (multipart/form-data)
router.post(
  '/admin/movies',
  authenticate, authorize('dev', 'cluster_manager'),
  upload.poster.fields([
    { name: 'poster', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
  ]),
  movieController.createMovie
);

// Sửa phim + (tùy chọn) thay poster/banner
router.put(
  '/admin/movies/:id',
  authenticate, authorize('dev', 'cluster_manager'),
  upload.poster.fields([
    { name: 'poster', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
  ]),
  movieController.updateMovie
);

// Đổi trạng thái phim (không cần upload ảnh)
router.patch(
  '/admin/movies/:id/status',
  authenticate, authorize('dev', 'cluster_manager'),
  movieController.updateMovieStatus
);

// Ẩn / Bỏ ẩn phim
router.patch(
  '/admin/movies/:id/toggle-hide',
  authenticate, authorize('dev', 'cluster_manager'),
  movieController.toggleHideMovie
);

// Upload ảnh thư viện phim (nhiều ảnh, tối đa 10)
router.post(
  '/admin/movies/:id/media',
  authenticate, authorize('dev'),
  upload.media.array('images', 10),
  movieController.addMovieMedia
);

// Xóa ảnh thư viện + xóa trên Cloudinary
router.delete(
  '/admin/movies/:id/media/:mediaId',
  authenticate, authorize('dev'),
  movieController.deleteMovieMedia
);

// Xóa phim (kèm xóa media & poster)
router.delete(
  '/admin/movies/:id',
  authenticate, authorize('dev'),
  movieController.deleteMovie
);

// Phân phối phim nhanh đến tất cả / nhiều cụm rạp
router.post(
  '/admin/movies/:id/distribute-all',
  authenticate, authorize('dev'),
  movieController.distributeMovieToAll
);

// Phân phối phim đến cụm rạp (legacy — giữ lại cho tương thích)
router.post(
  '/admin/movies/:id/distribute',
  authenticate, authorize('dev'),
  movieController.distributeMovie
);

// ─── Banner Routes ────────────────────────────────────────
router.get('/banners', bannerController.getBanners);

// Tạo banner: nhận ảnh desktop + ảnh mobile (tùy chọn)
router.post(
  '/admin/banners',
  authenticate, authorize('dev'),
  upload.banner.fields([
    { name: 'image', maxCount: 1 },
    { name: 'mobile_image', maxCount: 1 },
  ]),
  bannerController.createBanner
);

// Sửa banner: tùy chọn thay ảnh desktop/mobile
router.put(
  '/admin/banners/:id',
  authenticate, authorize('dev'),
  upload.banner.fields([
    { name: 'image', maxCount: 1 },
    { name: 'mobile_image', maxCount: 1 },
  ]),
  bannerController.updateBanner
);

// Xóa banner + xóa ảnh trên Cloudinary
router.delete(
  '/admin/banners/:id',
  authenticate, authorize('dev'),
  bannerController.deleteBanner
);

module.exports = router;