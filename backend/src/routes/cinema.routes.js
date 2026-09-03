const express = require('express');
const router = express.Router();
const cinemaController = require('../controllers/cinema.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize, authorizeCluster } = require('../middlewares/authorize');
const upload = require('../middlewares/upload');

// ─── Public ───────────────────────────────────────────────
router.get('/cinemas', cinemaController.getCinemas);
router.get('/cinemas/:slug', cinemaController.getCinemaBySlug);
router.get('/cinemas/:id/screenings', cinemaController.getCinemaScreenings);

// ─── Dev — Quản lý cụm rạp ───────────────────────────────
// Tạo cụm rạp + upload ảnh (field name: "image")
router.post(
  '/admin/cinemas',
  authenticate, authorize('dev'),
  upload.cinema.single('image'),
  cinemaController.createCinema
);

// Sửa cụm rạp + (tùy chọn) thay ảnh
router.put(
  '/admin/cinemas/:id',
  authenticate, authorize('dev'),
  upload.cinema.single('image'),
  cinemaController.updateCinema
);

// Đổi trạng thái cụm rạp
router.patch(
  '/admin/cinemas/:id/status',
  authenticate, authorize('dev'),
  cinemaController.toggleCinemaStatus
);

// Xóa cụm rạp + xóa ảnh Cloudinary
router.delete(
  '/admin/cinemas/:id',
  authenticate, authorize('dev'),
  cinemaController.deleteCinema
);

// ─── Cluster Manager — Quản lý phòng chiếu ────────────────
// Tạo phòng chiếu cho cụm rạp
router.post(
  '/admin/cinemas/:clusterId/rooms',
  authenticate, authorize('dev', 'cluster_manager'),
  cinemaController.createRoom
);

// Tạo ghế cho phòng chiếu
router.post(
  '/admin/rooms/:id/seats',
  authenticate, authorize('dev', 'cluster_manager'),
  cinemaController.generateSeats
);

module.exports = router;
