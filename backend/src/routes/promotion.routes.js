const express = require('express');
const router = express.Router();
const ctrl = require('../controllers/promotion.controller');
const { authenticate, authenticateOptional } = require('../middlewares/authenticate');

router.get('/', ctrl.getActivePromotions);
router.post('/verify', authenticateOptional, ctrl.verifyPromotion);

module.exports = router;
