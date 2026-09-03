const router = require('express').Router();
const ctrl = require('../controllers/cinemaManager.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

// Tất cả routes cần đăng nhập + role cinema_manager hoặc dev
router.use(authenticate, authorize('cinema_manager'));

router.get('/dashboard', ctrl.getDashboard);
router.get('/cinema', ctrl.getCinemaDetails);
router.get('/movies', ctrl.getDistributedMovies);
router.get('/screenings', ctrl.getScreenings);
router.post('/screenings', ctrl.createScreening);
router.get('/staff', ctrl.getStaff);
router.post('/staff', ctrl.createStaff);
router.patch('/staff/:userId/status', ctrl.toggleStaffStatus);
router.delete('/staff/:userId', ctrl.removeStaff);

router.get('/fnb-stock', ctrl.getFnbStock);
router.put('/fnb-stock/:id', ctrl.updateFnbStock);

module.exports = router;
