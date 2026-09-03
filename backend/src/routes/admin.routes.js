const router = require('express').Router();
const ctrl = require('../controllers/admin.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

// Dev — full admin access
router.use(authenticate);

// Stats — Dev và Investor
router.get('/stats', authorize('dev', 'investor'), ctrl.getSystemStats);

// Quản lý users — chỉ Dev
router.get('/users', authorize('dev'), ctrl.getUsers);
router.patch('/users/:id/role', authorize('dev'), ctrl.changeUserRole);
router.patch('/users/:id/status', authorize('dev'), ctrl.toggleUserStatus);
router.post('/users/create-staff', authorize('dev'), ctrl.createStaffAccount);
router.post('/users/:id/assign-cluster', authorize('dev'), ctrl.assignToCluster);

// Cluster Manager tạo tài khoản cinema_manager
router.post('/cinema-managers', authorize('cluster_manager'), ctrl.createCinemaManager);

module.exports = router;
