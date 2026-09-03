# 🔴 Redis Flows — Cinema Booking System
## Ngày 2 · 3 · 4 (25–27/06/2026)

> **Redis dùng cho:** Seat Hold (TTL 15 phút) · Booking Lock (30s) · Payment Idempotency (1h) · Callback Dedup (24h)

---

## 📦 Cài Đặt & Kết Nối

```bash
npm install ioredis node-cron
```

### `src/config/redis.js`
```js
const Redis = require('ioredis');
const redis = new Redis({
  host: process.env.REDIS_HOST || '127.0.0.1',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
  db: 0,
  retryStrategy: (times) => Math.min(times * 50, 2000),
});
redis.on('connect', () => console.log(' Redis connected'));
redis.on('error', (err) => console.error(' Redis error:', err.message));
module.exports = redis;
```

### Thêm vào `.env`
```env
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=
FRONTEND_URL=http://localhost:5173
```

---

## 📋 Bảng Redis Keys

| Key | TTL | Mục đích |
|-----|-----|----------|
| `seat_status:{screeningId}` | 60s | Cache sơ đồ ghế |
| `seat_hold:{screeningId}:{seatId}` | 900s | Giữ ghế tạm (atomic NX) |
| `booking_lock:{userId}` | 30s | Chống double submit |
| `booking_session:{bookingId}` | 900s | Session đặt vé |
| `payment_idem:{bookingId}:{method}` | 3600s | Idempotent payment URL |
| `payment_cb:{txnRef}` | 86400s | Dedup callback từ cổng TT |

---

## 🗓️ NGÀY 2 — Screening & Seat Management

### Luồng GET /screenings/:id/seats
```
Client → GET /screenings/5/seats
         │
         ▼
   Redis GET seat_status:5 ?
         │
    ┌────┴────┐
  HIT (60s)  MISS
    │          │
    ▼          ▼
  Return     MySQL: Seat + ScreeningSeatPrice
  cache      MySQL: BookingSeat (pending/confirmed) → booked
             Redis KEYS seat_hold:5:* → held
             Merge trạng thái
             SET seat_status:5 ... EX 60
             Return data
```

### `src/controllers/screening.controller.js`
```js
const { Op } = require('sequelize');
const db = require('../../models');
const redis = require('../config/redis');

// GET /api/screenings/:id
exports.getScreeningDetail = async (req, res) => {
  try {
    const screening = await db.Screening.findByPk(req.params.id, {
      include: [
        { model: db.Movie, attributes: ['title', 'duration_min', 'poster_url', 'age_limit'] },
        { model: db.Room, attributes: ['name', 'room_type', 'total_seats'] },
      ],
    });
    if (!screening) return res.status(404).json({ success: false, message: 'Suất chiếu không tồn tại' });
    return res.json({ success: true, data: screening });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/screenings/:id/seats
exports.getScreeningSeats = async (req, res) => {
  try {
    const { id: screeningId } = req.params;
    const cacheKey = `seat_status:${screeningId}`;

    // 1. Redis cache
    const cached = await redis.get(cacheKey);
    if (cached) return res.json({ success: true, source: 'cache', data: JSON.parse(cached) });

    // 2. Lấy room_id
    const screening = await db.Screening.findByPk(screeningId, { attributes: ['room_id'] });
    if (!screening) return res.status(404).json({ success: false, message: 'Không tìm thấy suất chiếu' });

    // 3. Query ghế + giá
    const seats = await db.Seat.findAll({
      where: { room_id: screening.room_id },
      include: [{
        model: db.ScreeningSeatPrice,
        where: { screening_id: screeningId },
        required: false,
        attributes: ['price'],
      }],
      order: [['row_label', 'ASC'], ['seat_number', 'ASC']],
    });

    // 4. Ghế đã booked (MySQL)
    const bookedSeats = await db.BookingSeat.findAll({
      include: [{
        model: db.Booking,
        where: { screening_id: screeningId, status: { [Op.in]: ['pending', 'confirmed'] } },
        required: true,
      }],
      attributes: ['seat_id'],
    });
    const bookedSet = new Set(bookedSeats.map((bs) => bs.seat_id));

    // 5. Ghế đang bị hold (Redis)
    const holdKeys = await redis.keys(`seat_hold:${screeningId}:*`);
    const heldSet = new Set(holdKeys.map((k) => parseInt(k.split(':')[2])));

    // 6. Merge trạng thái
    const result = seats.map((seat) => {
      let status = 'available';
      if (bookedSet.has(seat.id)) status = 'booked';
      else if (heldSet.has(seat.id)) status = 'held';
      return {
        id: seat.id,
        row_label: seat.row_label,
        seat_number: seat.seat_number,
        seat_type: seat.seat_type,
        status,
        price: seat.ScreeningSeatPrices?.[0]?.price ?? null,
      };
    });

    // 7. Cache 60s
    await redis.set(cacheKey, JSON.stringify(result), 'EX', 60);
    return res.json({ success: true, source: 'db', data: result });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/admin/screenings
exports.createScreening = async (req, res) => {
  try {
    const { movie_id, room_id, start_time, base_price, format, language, subtitle } = req.body;

    const movie = await db.Movie.findByPk(movie_id, { attributes: ['duration_min'] });
    if (!movie) return res.status(404).json({ success: false, message: 'Phim không tồn tại' });

    const endTime = new Date(new Date(start_time).getTime() + movie.duration_min * 60000 + 15 * 60000);

    const conflict = await db.Screening.findOne({
      where: {
        room_id,
        status: { [Op.in]: ['scheduled', 'ongoing'] },
        [Op.or]: [
          { start_time: { [Op.between]: [start_time, endTime] } },
          { end_time: { [Op.between]: [start_time, endTime] } },
        ],
      },
    });
    if (conflict) return res.status(409).json({ success: false, message: 'Phòng đã có suất trong khung giờ này' });

    const screening = await db.Screening.create({
      movie_id, room_id, start_time, end_time: endTime,
      base_price, format: format || '2D', language: language || 'VI',
      subtitle: subtitle || 'VI', status: 'scheduled',
    });
    return res.status(201).json({ success: true, data: screening });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// PUT /api/admin/screenings/:id
exports.updateScreening = async (req, res) => {
  try {
    const screening = await db.Screening.findByPk(req.params.id);
    if (!screening) return res.status(404).json({ success: false, message: 'Không tìm thấy suất chiếu' });
    if (screening.status !== 'scheduled')
      return res.status(400).json({ success: false, message: 'Chỉ sửa được suất chưa bắt đầu' });
    await screening.update(req.body);
    await redis.del(`seat_status:${req.params.id}`);
    return res.json({ success: true, data: screening });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/admin/screenings/:id
exports.deleteScreening = async (req, res) => {
  try {
    const screening = await db.Screening.findByPk(req.params.id);
    if (!screening) return res.status(404).json({ success: false, message: 'Không tìm thấy suất chiếu' });
    const confirmed = await db.Booking.count({ where: { screening_id: req.params.id, status: 'confirmed' } });
    if (confirmed > 0) return res.status(400).json({ success: false, message: 'Không thể hủy suất đã có vé xác nhận' });
    await screening.update({ status: 'cancelled' });
    await redis.del(`seat_status:${req.params.id}`);
    return res.json({ success: true, message: 'Đã hủy suất chiếu' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
```

### `src/routes/screening.routes.js`
```js
const router = require('express').Router();
const ctrl = require('../controllers/screening.controller');
const authenticate = require('../middlewares/authenticate');
const authorize = require('../middlewares/authorize');

// Public
router.get('/:id', ctrl.getScreeningDetail);
router.get('/:id/seats', ctrl.getScreeningSeats);

// Admin
router.post('/admin/screenings', authenticate, authorize('admin', 'cinema_manager'), ctrl.createScreening);
router.put('/admin/screenings/:id', authenticate, authorize('admin', 'cinema_manager'), ctrl.updateScreening);
router.delete('/admin/screenings/:id', authenticate, authorize('admin', 'cinema_manager'), ctrl.deleteScreening);

module.exports = router;
```

---

## 🗓️ NGÀY 3 — Booking Core (Atomic Seat Lock)

### Luồng POST /bookings
```
Client: { screening_id, seat_ids:[1,2,3], fnb_items:[...] }
         │
[1] booking_lock:{userId} SET NX EX 30 → FAIL? 429
         │
[2] Screening: scheduled? chưa bắt đầu?
         │
[3] MySQL: BookingSeat pending/confirmed? → 409
         │
[4] Redis PIPELINE: seat_hold:{scr}:{seat} SET NX EX 900
    → Bất kỳ FAIL? Rollback tất cả → 409
         │
[5] MySQL Transaction:
    CREATE Booking (pending, expires_at +15m)
    BULK CREATE BookingSeat
    BULK CREATE BookingFnb
         │
[6] SET booking_session:{bookingId} EX 900
    DEL seat_status:{screeningId}
         │
Release booking_lock → 201 { booking_id, grand_total, expires_at }
```

### `src/services/booking.service.js`
```js
const redis = require('../config/redis');
const db = require('../../models');
const { Op } = require('sequelize');

const SEAT_HOLD_TTL = 900;
const BOOKING_LOCK_TTL = 30;

// Atomic hold nhiều ghế
async function holdSeats(screeningId, seatIds, userId) {
  const pipeline = redis.pipeline();
  for (const seatId of seatIds) {
    pipeline.set(`seat_hold:${screeningId}:${seatId}`, userId, 'NX', 'EX', SEAT_HOLD_TTL);
  }
  const results = await pipeline.exec();

  const failed = results.map(([, val], idx) => ({ val, idx })).filter(({ val }) => val === null);

  if (failed.length > 0) {
    // Rollback
    const rb = redis.pipeline();
    results.forEach(([, val], idx) => {
      if (val === 'OK') rb.del(`seat_hold:${screeningId}:${seatIds[idx]}`);
    });
    await rb.exec();
    return { success: false, conflictSeatId: seatIds[failed[0].idx] };
  }
  return { success: true };
}

// Giải phóng ghế
async function releaseSeats(screeningId, seatIds) {
  if (!seatIds?.length) return;
  const pipeline = redis.pipeline();
  for (const seatId of seatIds) pipeline.del(`seat_hold:${screeningId}:${seatId}`);
  await pipeline.exec();
}

// Booking lock
async function acquireBookingLock(userId) {
  return (await redis.set(`booking_lock:${userId}`, '1', 'NX', 'EX', BOOKING_LOCK_TTL)) === 'OK';
}
async function releaseBookingLock(userId) {
  await redis.del(`booking_lock:${userId}`);
}

// Tính tổng tiền
async function calculateTotal(screeningId, seatIds, fnbItems = []) {
  const screening = await db.Screening.findByPk(screeningId, { attributes: ['base_price'] });
  const seatPrices = await db.ScreeningSeatPrice.findAll({
    where: { screening_id: screeningId, seat_id: { [Op.in]: seatIds } },
  });
  const priceMap = Object.fromEntries(seatPrices.map((sp) => [sp.seat_id, parseFloat(sp.price)]));

  let seat_total = 0;
  for (const seatId of seatIds) {
    seat_total += priceMap[seatId] ?? parseFloat(screening.base_price);
  }

  let fnb_total = 0;
  if (fnbItems.length) {
    const fnbs = await db.FnbItem.findAll({
      where: { id: { [Op.in]: fnbItems.map((f) => f.fnb_id) } },
      attributes: ['id', 'price'],
    });
    const fnbMap = Object.fromEntries(fnbs.map((f) => [f.id, parseFloat(f.price)]));
    for (const item of fnbItems) fnb_total += (fnbMap[item.fnb_id] || 0) * (item.quantity || 1);
  }

  return { seat_total, fnb_total, grand_total: seat_total + fnb_total };
}

module.exports = { holdSeats, releaseSeats, acquireBookingLock, releaseBookingLock, calculateTotal };
```

### `src/controllers/booking.controller.js`
```js
const db = require('../../models');
const redis = require('../config/redis');
const bookingService = require('../services/booking.service');
const { Op } = require('sequelize');

// POST /api/bookings
exports.createBooking = async (req, res) => {
  const userId = req.user.id;
  let lockAcquired = false;
  try {
    const { screening_id, seat_ids, fnb_items = [] } = req.body;
    if (!screening_id || !seat_ids?.length)
      return res.status(400).json({ success: false, message: 'Thiếu suất chiếu hoặc ghế' });
    if (seat_ids.length > 8)
      return res.status(400).json({ success: false, message: 'Tối đa 8 ghế mỗi lần' });

    // [1] Lock
    lockAcquired = await bookingService.acquireBookingLock(userId);
    if (!lockAcquired) return res.status(429).json({ success: false, message: 'Bạn đang có booking đang xử lý' });

    // [2] Screening
    const screening = await db.Screening.findByPk(screening_id);
    if (!screening || screening.status !== 'scheduled')
      return res.status(400).json({ success: false, message: 'Suất chiếu không hợp lệ' });
    if (new Date(screening.start_time) < new Date())
      return res.status(400).json({ success: false, message: 'Suất chiếu đã bắt đầu' });

    // [3] MySQL check
    const alreadyBooked = await db.BookingSeat.findOne({
      where: { seat_id: { [Op.in]: seat_ids } },
      include: [{ model: db.Booking, where: { screening_id, status: { [Op.in]: ['pending', 'confirmed'] } }, required: true }],
    });
    if (alreadyBooked)
      return res.status(409).json({ success: false, message: 'Ghế đã có người đặt', seat_id: alreadyBooked.seat_id });

    // [4] Redis hold
    const holdResult = await bookingService.holdSeats(screening_id, seat_ids, userId);
    if (!holdResult.success)
      return res.status(409).json({ success: false, message: 'Ghế đang được người khác giữ', seat_id: holdResult.conflictSeatId });

    // [5] Tính tiền + tạo booking
    const { seat_total, fnb_total, grand_total } = await bookingService.calculateTotal(screening_id, seat_ids, fnb_items);
    const t = await db.sequelize.transaction();
    try {
      const booking = await db.Booking.create({
        user_id: userId, screening_id, status: 'pending',
        seat_total, fnb_total, discount_amount: 0, grand_total,
        expires_at: new Date(Date.now() + 15 * 60 * 1000),
      }, { transaction: t });

      await db.BookingSeat.bulkCreate(
        seat_ids.map((sid) => ({ booking_id: booking.id, seat_id: sid, status: 'pending' })),
        { transaction: t }
      );
      if (fnb_items.length) {
        await db.BookingFnb.bulkCreate(
          fnb_items.map((f) => ({ booking_id: booking.id, fnb_item_id: f.fnb_id, quantity: f.quantity || 1 })),
          { transaction: t }
        );
      }
      await t.commit();

      // [6] Redis session + invalidate
      await redis.set(`booking_session:${booking.id}`, JSON.stringify({ userId, seat_ids, screening_id }), 'EX', 900);
      await redis.del(`seat_status:${screening_id}`);

      return res.status(201).json({ success: true, data: { booking_id: booking.id, seat_total, fnb_total, grand_total, expires_at: booking.expires_at } });
    } catch (dbErr) {
      await t.rollback();
      await bookingService.releaseSeats(screening_id, seat_ids);
      throw dbErr;
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  } finally {
    if (lockAcquired) await bookingService.releaseBookingLock(userId);
  }
};

// GET /api/bookings/:id
exports.getBookingDetail = async (req, res) => {
  try {
    const booking = await db.Booking.findOne({
      where: { id: req.params.id, user_id: req.user.id },
      include: [
        { model: db.BookingSeat, include: [{ model: db.Seat, attributes: ['row_label', 'seat_number', 'seat_type'] }] },
        { model: db.BookingFnb, include: [{ model: db.FnbItem, attributes: ['name', 'price', 'image_url'] }] },
        { model: db.Screening, include: [{ model: db.Movie, attributes: ['title', 'poster_url'] }, { model: db.Room, attributes: ['name'] }] },
      ],
    });
    if (!booking) return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    const ttl = await redis.ttl(`booking_session:${req.params.id}`);
    return res.json({ success: true, data: { ...booking.toJSON(), remaining_seconds: Math.max(0, ttl) } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/user/bookings  (hoặc /api/bookings/history)
exports.getUserBookings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const where = { user_id: req.user.id };
    if (status) where.status = status;
    const { rows, count } = await db.Booking.findAndCountAll({
      where,
      include: [{ model: db.Screening, include: [{ model: db.Movie, attributes: ['title', 'poster_url'] }] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
    });
    return res.json({ success: true, data: rows, pagination: { total: count, page: +page, limit: +limit } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/bookings/:id/cancel
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await db.Booking.findOne({
      where: { id: req.params.id, user_id: req.user.id },
      include: [{ model: db.BookingSeat, attributes: ['seat_id'] }],
    });
    if (!booking) return res.status(404).json({ success: false, message: 'Không tìm thấy booking' });
    if (booking.status === 'confirmed') return res.status(400).json({ success: false, message: 'Không thể hủy booking đã thanh toán' });
    if (booking.status === 'cancelled') return res.status(400).json({ success: false, message: 'Booking đã bị hủy' });

    const seatIds = booking.BookingSeats.map((bs) => bs.seat_id);
    await bookingService.releaseSeats(booking.screening_id, seatIds);
    await redis.del(`booking_session:${req.params.id}`);
    await booking.update({ status: 'cancelled' });
    await db.BookingSeat.update({ status: 'cancelled' }, { where: { booking_id: req.params.id } });
    await redis.del(`seat_status:${booking.screening_id}`);
    return res.json({ success: true, message: 'Đã hủy booking' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
```

### `src/routes/booking.routes.js`
```js
const router = require('express').Router();
const ctrl = require('../controllers/booking.controller');
const authenticate = require('../middlewares/authenticate');

router.use(authenticate);
router.post('/', ctrl.createBooking);
router.get('/history', ctrl.getUserBookings);
router.get('/:id', ctrl.getBookingDetail);
router.delete('/:id/cancel', ctrl.cancelBooking);

module.exports = router;
```

---

## 🗓️ NGÀY 4 — Payment Integration

### Luồng VNPay/MoMo
```
POST /payments/vnpay { booking_id }
         │
  Booking pending? expires_at > NOW?
         │
  GET payment_idem:{bookingId}:vnpay → tồn tại? Return URL cũ
         │ (MISS)
  Gọi VNPay API → payUrl + txnRef
  SET payment_idem:{bookingId}:vnpay ... EX 3600
  Return { payUrl }

─── CALLBACK ───────────────────────

GET /payments/vnpay/callback?vnp_TxnRef=...
         │
  GET payment_cb:{txnRef} → tồn tại? 200 (đã xử lý)
         │ (MISS)
  Verify HMAC → INVALID? 400
         │
  MySQL Transaction:
    Booking.status = confirmed
    BookingSeat.status = confirmed
    CREATE Payment record
         │
  releaseSeats + DEL booking_session + DEL seat_status
  SET payment_cb:{txnRef} 1 EX 86400
  Redirect /payment/result?status=success
```

### `src/services/vnpay.service.js`
```js
const crypto = require('crypto');
const qs = require('qs');

function createPaymentUrl({ bookingId, amount, ipAddr }) {
  const date = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
  const txnRef = `${bookingId}_${Date.now()}`;
  const params = {
    vnp_Version: '2.1.0', vnp_Command: 'pay',
    vnp_TmnCode: process.env.VNPAY_TMN_CODE,
    vnp_Amount: Math.round(amount * 100),
    vnp_CreateDate: date, vnp_CurrCode: 'VND',
    vnp_IpAddr: ipAddr || '127.0.0.1', vnp_Locale: 'vn',
    vnp_OrderInfo: `Thanh toan booking ${bookingId}`,
    vnp_OrderType: 'other',
    vnp_ReturnUrl: process.env.VNPAY_RETURN_URL,
    vnp_TxnRef: txnRef,
  };
  const sorted = Object.fromEntries(Object.entries(params).sort());
  const signData = qs.stringify(sorted, { encode: false });
  const signature = crypto.createHmac('sha512', process.env.VNPAY_HASH_SECRET)
    .update(Buffer.from(signData, 'utf-8')).digest('hex');
  return { payUrl: `${process.env.VNPAY_URL}?${signData}&vnp_SecureHash=${signature}`, txnRef };
}

function verifyCallback(query) {
  const { vnp_SecureHash, vnp_SecureHashType, ...params } = query;
  const sorted = Object.fromEntries(Object.entries(params).filter(([k]) => k.startsWith('vnp_')).sort());
  const signData = qs.stringify(sorted, { encode: false });
  const check = crypto.createHmac('sha512', process.env.VNPAY_HASH_SECRET)
    .update(Buffer.from(signData, 'utf-8')).digest('hex');
  return check === vnp_SecureHash;
}

module.exports = { createPaymentUrl, verifyCallback };
```

### `src/services/momo.service.js`
```js
const crypto = require('crypto');
const axios = require('axios');

async function createPaymentUrl({ bookingId, amount }) {
  const requestId = `${process.env.MOMO_PARTNER_CODE}_${Date.now()}`;
  const orderId = `CINEMA_${bookingId}_${Date.now()}`;
  const rawSig = [
    `accessKey=${process.env.MOMO_ACCESS_KEY}`, `amount=${amount}`,
    `extraData=`, `ipnUrl=${process.env.MOMO_IPN_URL}`,
    `orderId=${orderId}`, `orderInfo=Thanh toan ve xem phim`,
    `partnerCode=${process.env.MOMO_PARTNER_CODE}`,
    `redirectUrl=${process.env.MOMO_REDIRECT_URL}`,
    `requestId=${requestId}`, `requestType=payWithMethod`,
  ].join('&');
  const signature = crypto.createHmac('sha256', process.env.MOMO_SECRET_KEY).update(rawSig).digest('hex');
  const { data } = await axios.post(process.env.MOMO_ENDPOINT, {
    partnerCode: process.env.MOMO_PARTNER_CODE, partnerName: 'Cinema Booking',
    storeId: 'MainStore', requestId, amount, orderId,
    orderInfo: 'Thanh toan ve xem phim',
    redirectUrl: process.env.MOMO_REDIRECT_URL,
    ipnUrl: process.env.MOMO_IPN_URL,
    lang: 'vi', requestType: 'payWithMethod', autoCapture: true, extraData: '', signature,
  });
  if (data.resultCode !== 0) throw new Error(data.message || 'MoMo error');
  return { payUrl: data.payUrl, orderId };
}

function verifyCallback(body) {
  const { signature, ...rest } = body;
  const rawSig = [
    `accessKey=${process.env.MOMO_ACCESS_KEY}`, `amount=${rest.amount}`,
    `extraData=${rest.extraData}`, `message=${rest.message}`,
    `orderId=${rest.orderId}`, `orderInfo=${rest.orderInfo}`,
    `orderType=${rest.orderType}`, `partnerCode=${rest.partnerCode}`,
    `payType=${rest.payType}`, `requestId=${rest.requestId}`,
    `responseTime=${rest.responseTime}`, `resultCode=${rest.resultCode}`,
    `transId=${rest.transId}`,
  ].join('&');
  return crypto.createHmac('sha256', process.env.MOMO_SECRET_KEY).update(rawSig).digest('hex') === signature;
}

module.exports = { createPaymentUrl, verifyCallback };
```

### `src/controllers/payment.controller.js`
```js
const db = require('../../models');
const redis = require('../config/redis');
const bookingService = require('../services/booking.service');
const vnpayService = require('../services/vnpay.service');
const momoService = require('../services/momo.service');

// Helper: confirm sau thanh toán thành công
async function confirmBooking(bookingId, transactionRef, method, amount) {
  const t = await db.sequelize.transaction();
  try {
    const booking = await db.Booking.findByPk(bookingId, {
      include: [{ model: db.BookingSeat, attributes: ['seat_id'] }],
      transaction: t,
    });
    if (!booking) throw new Error('Booking not found');
    await booking.update({ status: 'confirmed' }, { transaction: t });
    await db.BookingSeat.update({ status: 'confirmed' }, { where: { booking_id: bookingId }, transaction: t });
    await db.Payment.create({
      booking_id: bookingId, method, amount,
      transaction_ref: transactionRef, status: 'success', paid_at: new Date(),
    }, { transaction: t });
    await t.commit();
    // Cleanup Redis
    const seatIds = booking.BookingSeats.map((bs) => bs.seat_id);
    await bookingService.releaseSeats(booking.screening_id, seatIds);
    await redis.del(`booking_session:${bookingId}`);
    await redis.del(`seat_status:${booking.screening_id}`);
  } catch (err) {
    await t.rollback();
    throw err;
  }
}

// POST /api/payments/vnpay
exports.createVnpayPayment = async (req, res) => {
  try {
    const { booking_id } = req.body;
    const booking = await db.Booking.findOne({ where: { id: booking_id, user_id: req.user.id, status: 'pending' } });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking không hợp lệ' });
    if (booking.expires_at < new Date()) return res.status(400).json({ success: false, message: 'Booking đã hết hạn' });

    const idemKey = `payment_idem:${booking_id}:vnpay`;
    const cached = await redis.get(idemKey);
    if (cached) return res.json({ success: true, data: JSON.parse(cached), source: 'cache' });

    const ip = req.headers['x-forwarded-for'] || req.ip;
    const { payUrl, txnRef } = vnpayService.createPaymentUrl({ bookingId: booking_id, amount: booking.grand_total, ipAddr: ip });
    await redis.set(idemKey, JSON.stringify({ payUrl, txnRef }), 'EX', 3600);
    return res.json({ success: true, data: { payUrl, txnRef } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/payments/vnpay/callback
exports.vnpayCallback = async (req, res) => {
  try {
    const query = req.query;
    const txnRef = query.vnp_TxnRef;
    const FRONTEND = process.env.FRONTEND_URL || 'http://localhost:5173';
    const dedupKey = `payment_cb:${txnRef}`;

    if (await redis.get(dedupKey)) return res.redirect(`${FRONTEND}/payment/result?status=success`);
    if (!vnpayService.verifyCallback(query)) return res.status(400).send('Invalid signature');

    const bookingId = txnRef.split('_')[0];
    if (query.vnp_ResponseCode === '00') {
      await confirmBooking(bookingId, txnRef, 'vnpay', parseInt(query.vnp_Amount) / 100);
      await redis.set(dedupKey, '1', 'EX', 86400);
      return res.redirect(`${FRONTEND}/payment/result?status=success&bookingId=${bookingId}`);
    }
    return res.redirect(`${FRONTEND}/payment/result?status=failed&bookingId=${bookingId}`);
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/payments/momo
exports.createMomoPayment = async (req, res) => {
  try {
    const { booking_id } = req.body;
    const booking = await db.Booking.findOne({ where: { id: booking_id, user_id: req.user.id, status: 'pending' } });
    if (!booking) return res.status(404).json({ success: false, message: 'Booking không hợp lệ' });
    if (booking.expires_at < new Date()) return res.status(400).json({ success: false, message: 'Booking đã hết hạn' });

    const idemKey = `payment_idem:${booking_id}:momo`;
    const cached = await redis.get(idemKey);
    if (cached) return res.json({ success: true, data: JSON.parse(cached), source: 'cache' });

    const { payUrl, orderId } = await momoService.createPaymentUrl({ bookingId: booking_id, amount: booking.grand_total });
    await redis.set(idemKey, JSON.stringify({ payUrl, orderId }), 'EX', 3600);
    return res.json({ success: true, data: { payUrl, orderId } });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/payments/momo/callback
exports.momoCallback = async (req, res) => {
  try {
    const body = req.body;
    const { orderId, transId, resultCode } = body;
    const dedupKey = `payment_cb:momo_${transId}`;

    if (await redis.get(dedupKey)) return res.status(200).json({ resultCode: 0 });
    if (!momoService.verifyCallback(body)) return res.status(400).json({ resultCode: 99, message: 'Invalid signature' });

    const bookingId = orderId.split('_')[1];
    if (resultCode === 0) {
      await confirmBooking(bookingId, orderId, 'momo', body.amount);
      await redis.set(dedupKey, '1', 'EX', 86400);
    }
    return res.status(200).json({ resultCode: 0 });
  } catch (err) {
    return res.status(500).json({ resultCode: 99, message: err.message });
  }
};

// GET /api/payments/:id
exports.getPaymentStatus = async (req, res) => {
  try {
    const payment = await db.Payment.findOne({
      where: { booking_id: req.params.id },
      include: [{ model: db.Booking, where: { user_id: req.user.id } }],
    });
    if (!payment) return res.status(404).json({ success: false, message: 'Không tìm thấy thanh toán' });
    return res.json({ success: true, data: payment });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};
```

### `src/routes/payment.routes.js`
```js
const router = require('express').Router();
const ctrl = require('../controllers/payment.controller');
const authenticate = require('../middlewares/authenticate');

router.post('/vnpay', authenticate, ctrl.createVnpayPayment);
router.post('/momo', authenticate, ctrl.createMomoPayment);
router.get('/vnpay/callback', ctrl.vnpayCallback);    // VNPay redirect (GET)
router.post('/momo/callback', ctrl.momoCallback);      // MoMo IPN (POST)
router.get('/:id', authenticate, ctrl.getPaymentStatus);

module.exports = router;
```

---

## ⏰ Cron Job: Tự động hủy booking hết hạn

### `src/jobs/expireBookings.job.js`
```js
const cron = require('node-cron');
const { Op } = require('sequelize');
const db = require('../../models');
const redis = require('../config/redis');

// Chạy mỗi 2 phút
cron.schedule('*/2 * * * *', async () => {
  try {
    const expired = await db.Booking.findAll({
      where: { status: 'pending', expires_at: { [Op.lt]: new Date() } },
      include: [{ model: db.BookingSeat, attributes: ['seat_id'] }],
    });
    for (const booking of expired) {
      const seatIds = booking.BookingSeats.map((bs) => bs.seat_id);
      const pipeline = redis.pipeline();
      for (const seatId of seatIds) pipeline.del(`seat_hold:${booking.screening_id}:${seatId}`);
      pipeline.del(`booking_session:${booking.id}`);
      pipeline.del(`seat_status:${booking.screening_id}`);
      await pipeline.exec();

      await booking.update({ status: 'cancelled' });
      await db.BookingSeat.update({ status: 'cancelled' }, { where: { booking_id: booking.id } });
      console.log(`⏰ Booking #${booking.id} expired — released`);
    }
  } catch (err) {
    console.error('Cron expire booking error:', err.message);
  }
});
```

---

## 🔧 Đăng ký trong `app.js`

```js
// Screening (Ngày 2)
const screeningRoutes = require('./src/routes/screening.routes');
app.use('/api/screenings', screeningRoutes);

// Booking (Ngày 3)
const bookingRoutes = require('./src/routes/booking.routes');
app.use('/api/bookings', bookingRoutes);

// Payment (Ngày 4)
const paymentRoutes = require('./src/routes/payment.routes');
app.use('/api/payments', paymentRoutes);

// Cron jobs
require('./src/jobs/expireBookings.job');
```

---

## 🌐 Biến môi trường bổ sung

```env
# Redis
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
REDIS_PASSWORD=

# VNPay Sandbox
VNPAY_TMN_CODE=your_tmn_code
VNPAY_HASH_SECRET=your_hash_secret
VNPAY_URL=https://sandbox.vnpayment.vn/paymentv2/vpcpay.html
VNPAY_RETURN_URL=http://localhost:5173/payment/result

# MoMo Sandbox
MOMO_PARTNER_CODE=MOMOBKUN20180529
MOMO_ACCESS_KEY=klm05TvNBzhg7h7j
MOMO_SECRET_KEY=at67qH6mk8w5Y1nAyMoTKhpAVpGpIrXX
MOMO_ENDPOINT=https://test-payment.momo.vn/v2/gateway/api/create
MOMO_REDIRECT_URL=http://localhost:5173/payment/result
MOMO_IPN_URL=http://your-ngrok-url/api/payments/momo/callback

# Frontend
FRONTEND_URL=http://localhost:5173
```

---

## 🧪 Test Redis CLI nhanh

```bash
# Xem ghế đang bị hold
redis-cli keys "seat_hold:*"

# Ai giữ ghế seat 23 suất 5?
redis-cli get "seat_hold:5:23"

# TTL còn bao nhiêu giây?
redis-cli ttl "seat_hold:5:23"

# Force refresh cache sơ đồ ghế
redis-cli del "seat_status:5"

# Kiểm tra payment idempotency
redis-cli keys "payment_idem:*"
```

---

*Cập nhật: 25/06/2026 | Cinema Booking System*
