const crypto = require('crypto');
const axios = require('axios');
require('dotenv').config();

/**
 * Tạo link thanh toán MoMo
 * Docs: https://developers.momo.vn/v3/docs/payment/api/create-order/
 */
async function createPaymentUrl({ bookingId, amount, orderInfo }) {
  const partnerCode = process.env.MOMO_PARTNER_CODE || 'MOMO';
  const accessKey = process.env.MOMO_ACCESS_KEY;
  const secretKey = process.env.MOMO_SECRET_KEY;
  const redirectUrl = process.env.MOMO_REDIRECT_URL || 'http://localhost:5173/payment/result';
  const ipnUrl = process.env.MOMO_IPN_URL || 'http://localhost:5000/api/payments/momo/ipn';
  const endpoint = process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create';

  const requestId = `${bookingId}_${Date.now()}`;
  const orderId = requestId;
  const requestType = 'payWithMethod';
  const extraData = '';
  const autoCapture = true;
  const lang = 'vi';

  const rawSignature =
    `accessKey=${accessKey}` +
    `&amount=${amount}` +
    `&extraData=${extraData}` +
    `&ipnUrl=${ipnUrl}` +
    `&orderId=${orderId}` +
    `&orderInfo=${orderInfo || `Thanh toan booking ${bookingId}`}` +
    `&partnerCode=${partnerCode}` +
    `&redirectUrl=${redirectUrl}` +
    `&requestId=${requestId}` +
    `&requestType=${requestType}`;

  const signature = crypto.createHmac('sha256', secretKey)
    .update(rawSignature).digest('hex');

  const body = {
    partnerCode, partnerName: 'Cinema App', storeId: 'CinemaApp',
    requestId, amount, orderId,
    orderInfo: orderInfo || `Thanh toan booking ${bookingId}`,
    redirectUrl, ipnUrl, lang,
    requestType, autoCapture, extraData, signature,
  };

  const response = await axios.post(endpoint, body, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 10000,
  });

  if (response.data.resultCode !== 0) {
    throw new Error(`MoMo error: ${response.data.message}`);
  }

  return { payUrl: response.data.payUrl, orderId };
}

/**
 * Xác thực chữ ký IPN từ MoMo
 */
function verifyIpn(body) {
  const secretKey = process.env.MOMO_SECRET_KEY;
  const {
    partnerCode, orderId, requestId, amount, orderInfo,
    orderType, transId, resultCode, message, payType,
    responseTime, extraData, signature,
  } = body;

  const rawSignature =
    `accessKey=${process.env.MOMO_ACCESS_KEY}` +
    `&amount=${amount}` +
    `&extraData=${extraData}` +
    `&message=${message}` +
    `&orderId=${orderId}` +
    `&orderInfo=${orderInfo}` +
    `&orderType=${orderType}` +
    `&partnerCode=${partnerCode}` +
    `&payType=${payType}` +
    `&requestId=${requestId}` +
    `&responseTime=${responseTime}` +
    `&resultCode=${resultCode}` +
    `&transId=${transId}`;

  const check = crypto.createHmac('sha256', secretKey)
    .update(rawSignature).digest('hex');

  return check === signature;
}

module.exports = { createPaymentUrl, verifyIpn };
