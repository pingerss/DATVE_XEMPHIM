const router = require('express').Router({ mergeParams: true });
const ctrl = require('../controllers/distribution.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize, authorizeCluster } = require('../middlewares/authorize');

// Tất cả routes cần đăng nhập + quyền cluster
router.use(authenticate, authorize('dev', 'cluster_manager'));

// Xem danh sách phim đã phân phối
router.get('/', authorizeCluster(), ctrl.getClusterDistributions);

// Phân phối phim mới cho cụm
router.post('/', authorizeCluster(), ctrl.distributeMovieToCluster);

// Cập nhật distribution (max suất, ngày hết hạn)
router.put('/:id', authorizeCluster(), ctrl.updateDistribution);

// Đình chỉ phim
router.patch('/:id/suspend', authorizeCluster(), ctrl.suspendMovieInCluster);

// Kích hoạt lại phim
router.patch('/:id/reactivate', authorizeCluster(), ctrl.reactivateDistribution);

module.exports = router;
