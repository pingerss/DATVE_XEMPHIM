const router = require('express').Router();
const ctrl = require('../controllers/payment.controller');
const { authenticate, authenticateOptional } = require('../middlewares/authenticate');

// VNPay
router.post('/vnpay', authenticateOptional, ctrl.createVnpayPayment);
router.get('/vnpay/callback', ctrl.vnpayCallback);     // VNPay redirect về (GET)

// MoMo
router.post('/momo', authenticateOptional, ctrl.createMomoPayment);
router.post('/momo/ipn', ctrl.momoIpn);                // MoMo IPN webhook (POST, không cần auth)

// Xem trạng thái thanh toán theo booking_id
router.get('/:bookingId', authenticateOptional, ctrl.getPaymentStatus);

module.exports = router;