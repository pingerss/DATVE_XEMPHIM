const crypto = require('crypto');
const qs = require('qs');

// Hàm sắp xếp và mã hóa tham số theo tiêu chuẩn VNPay (khoảng trắng thành +)
function sortObject(obj) {
  let sorted = {};
  let str = [];
  let key;
  for (key in obj) {
    if (obj.hasOwnProperty(key)) {
      str.push(encodeURIComponent(key));
    }
  }
  str.sort();
  for (key = 0; key < str.length; key++) {
    sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
  }
  return sorted;
}

function createPaymentUrl({ bookingId, amount, ipAddr }) {
  // Định dạng ngày: yyyyMMddHHmmss theo múi giờ Việt Nam (GMT+7)
  const d = new Date();
  const gmt7Date = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  const date = gmt7Date.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);

  const txnRef = `${bookingId}_${Date.now()}`;
  
  // Làm sạch IP: VNPay chỉ chấp nhận IPv4. Nếu là IPv6 (chứa dấu :) fallback về 127.0.0.1
  let cleanIp = ipAddr || '127.0.0.1';
  if (cleanIp.includes(':') || cleanIp === 'localhost') {
    cleanIp = '127.0.0.1';
  }

  const params = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: process.env.VNPAY_TMN_CODE,
    vnp_Amount: Math.round(amount * 100),
    vnp_CreateDate: date,
    vnp_CurrCode: 'VND',
    vnp_IpAddr: cleanIp,
    vnp_Locale: 'vn',
    vnp_OrderInfo: `Thanh toan booking ${bookingId}`,
    vnp_OrderType: 'other',
    vnp_ReturnUrl: process.env.VNPAY_RETURN_URL,
    vnp_TxnRef: txnRef,
  };

  // Sắp xếp và mã hóa đối tượng tham số
  const sorted = sortObject(params);

  // Tạo chuỗi signData để tạo signature (vì đã mã hóa trước đó, nên set encode: false)
  const signData = qs.stringify(sorted, { encode: false });
  const signature = crypto.createHmac('sha512', process.env.VNPAY_HASH_SECRET)
    .update(Buffer.from(signData, 'utf-8')).digest('hex');

  // Gắn secure hash vào cuối chuỗi URL
  const payUrl = `${process.env.VNPAY_URL}?${signData}&vnp_SecureHash=${signature}`;

  return { payUrl, txnRef };
}

function verifyCallback(query) {
  const { vnp_SecureHash, vnp_SecureHashType, ...params } = query;
  // Chỉ lọc các tham số bắt đầu bằng vnp_
  const filtered = Object.fromEntries(
    Object.entries(params).filter(([k]) => k.startsWith('vnp_'))
  );
  const sorted = sortObject(filtered);
  const signData = qs.stringify(sorted, { encode: false });
  const check = crypto.createHmac('sha512', process.env.VNPAY_HASH_SECRET)
    .update(Buffer.from(signData, 'utf-8')).digest('hex');
  return check === vnp_SecureHash;
}

module.exports = { createPaymentUrl, verifyCallback };