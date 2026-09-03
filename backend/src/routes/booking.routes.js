const router = require('express').Router();
const ctrl = require('../controllers/booking.controller');
const { authenticate, authenticateOptional } = require('../middlewares/authenticate');

const { validateCreateBooking } = require('../middlewares/validate');

// Public route cho khách chưa đăng nhập (hoặc đã đăng nhập)
router.post('/hold', ctrl.holdTemporarySeats);
router.post('/release', ctrl.releaseTemporarySeats);

// Cho phép mua vé không cần đăng nhập
router.post('/', authenticateOptional, validateCreateBooking, ctrl.createBooking);

// Cho phép khách vãng lai và user xem booking detail
router.get('/:id', authenticateOptional, ctrl.getBookingDetail);

// Các route dưới đây yêu cầu đăng nhập
router.use(authenticate);
router.get('/history', ctrl.getUserBookings);
router.delete('/:id/cancel', ctrl.cancelBooking);

module.exports = router;