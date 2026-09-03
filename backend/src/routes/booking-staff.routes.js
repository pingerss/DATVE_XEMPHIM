const router = require('express').Router();
const bookingCtrl = require('../controllers/booking.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize } = require('../middlewares/authorize');

// Tất cả routes cần đăng nhập + role cinema_staff hoặc dev
router.use(authenticate, authorize('dev', 'cinema_staff', 'cinema_manager', 'cluster_manager'));

// Đặt vé dùm khách (walk-in)
router.post('/walk-in', bookingCtrl.createWalkInBooking);

// Tra cứu khách hàng bằng Email/SĐT
router.get('/users/lookup', bookingCtrl.lookupCustomer);

// Kiểm tra trạng thái đơn hàng (Polling)
router.get('/:id/status', bookingCtrl.getBookingStatus);

// Xem bookings theo cluster
router.get('/cluster', bookingCtrl.getClusterBookings);

module.exports = router;
