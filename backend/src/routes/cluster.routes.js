const router = require('express').Router();
const ctrl = require('../controllers/cluster.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');
const upload = require('../middlewares/upload');

router.use(authenticate, authorize('cluster_manager'));

// Dashboard
router.get('/dashboard', ctrl.getDashboard);

// Quản lý Rạp (Cinema)
router.get('/cinemas', ctrl.getCinemas);
router.post('/cinemas', ctrl.createCinema);
router.patch('/cinemas/:id/status', ctrl.toggleCinemaStatus);

// Quản lý Phòng chiếu (Room)
router.get('/cinemas/:cinemaId/rooms', ctrl.getRooms);
router.post('/cinemas/:cinemaId/rooms', ctrl.createRoom);

// Tạo Quản lý Rạp (Cinema Manager)
router.post('/cinema-managers', ctrl.createCinemaManagerForCinema);

// Tạo phim mới — cluster_manager tạo phim (upload poster + banner)
router.post(
  '/movies',
  upload.poster.fields([{ name: 'poster', maxCount: 1 }, { name: 'banner', maxCount: 1 }]),
  ctrl.createMovie
);

// Cập nhật thông tin phim
router.patch(
  '/movies/:id',
  upload.poster.fields([{ name: 'poster', maxCount: 1 }, { name: 'banner', maxCount: 1 }]),
  ctrl.updateMovie
);

// Xem phim hệ thống (kèm trạng thái phân phối của cụm)
router.get('/movies/all', ctrl.getAllMovies);

const promoCtrl = require('../controllers/promotion.controller');

// Phân phối phim cho rạp trong cụm (kèm max_screenings_per_day)
router.get('/distributions', ctrl.getDistributions);
router.post('/distributions', ctrl.distributeMovie);
router.patch('/distributions/:id/suspend', ctrl.suspendDistribution);
router.patch('/distributions/:id/reactivate', ctrl.reactivateDistribution);
router.patch('/distributions/:id', ctrl.updateDistribution);

// Quản lý mã giảm giá
router.get('/promotions', promoCtrl.getClusterPromotions);
router.post('/promotions', promoCtrl.createClusterPromotion);
router.post('/promotions/:id/distribute', promoCtrl.distributePromotion);

// Gửi báo cáo doanh thu
router.post('/revenue/report', ctrl.submitRevenueReport);

module.exports = router;
