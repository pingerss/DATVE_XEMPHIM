const router = require('express').Router();
const ctrl = require('../controllers/checkin.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

// Tất cả routes cần đăng nhập + role cinema_staff hoặc dev
router.use(authenticate, authorize('dev', 'cinema_staff'));

// Check-in vé
router.post('/check-in', ctrl.checkInTicket);

// Tra cứu booking theo code
router.get('/bookings/lookup', ctrl.lookupBooking);

// Xem suất chiếu hôm nay
router.get('/screenings/today', ctrl.getTodayScreenings);

module.exports = router;
