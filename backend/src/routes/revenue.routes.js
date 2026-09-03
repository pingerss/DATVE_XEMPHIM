const router = require('express').Router();
const ctrl = require('../controllers/revenue.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

// Doanh thu toàn hệ thống — Dev, Investor
router.get('/system', authenticate, authorize('dev', 'investor'), ctrl.getSystemRevenue);

// Doanh thu theo phim — Dev, Investor
router.get('/movies', authenticate, authorize('dev', 'investor'), ctrl.getMovieRevenue);

// Doanh thu theo cụm rạp — Dev, Investor, Cluster Manager (cụm mình)
router.get('/clusters/:id', authenticate, authorize('dev', 'investor', 'cluster_manager'), ctrl.getClusterRevenue);

// Doanh thu theo rạp — Dev, Investor, Cluster Manager, Cinema Manager
router.get('/cinemas/:id', authenticate, authorize('dev', 'investor', 'cluster_manager', 'cinema_manager'), ctrl.getCinemaRevenue);

// Lấy danh sách báo cáo doanh thu từ cụm rạp gửi lên (Investor/Dev)
router.get('/reports', authenticate, authorize('dev', 'investor'), ctrl.getRevenueReports);

// Đánh dấu báo cáo đã đọc
router.patch('/reports/:id/read', authenticate, authorize('dev', 'investor'), ctrl.markReportAsRead);

module.exports = router;

