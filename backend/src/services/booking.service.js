const redis = require('../config/redis');
const db = require('../../models');
const { Op } = require('sequelize');

const SEAT_HOLD_TTL = 900;   // 15 phút (Hard Hold)
const SOFT_HOLD_TTL = 300;   // 5 phút (Soft Hold)
const BOOKING_LOCK_TTL = 30; // 30 giây

const holdScript = `
  local key = KEYS[1]
  local owner = ARGV[1]
  local ttl = ARGV[2]
  local prevOwner = ARGV[3] or ''
  local current = redis.call('GET', key)
  if current == false or current == owner or (prevOwner ~= '' and current == prevOwner) then
    redis.call('SET', key, owner, 'EX', ttl)
    return 1
  else
    return 0
  end
`;

// Atomic hold nhiều ghế (Hỗ trợ gia hạn nếu đúng chủ sở hữu hoặc chuyển quyền từ clientSessionId sang userId)
async function holdSeats(screeningId, seatIds, ownerId, ttl = SEAT_HOLD_TTL, prevOwner = '') {
  const pipeline = redis.pipeline();
  for (const seatId of seatIds) {
    pipeline.eval(holdScript, 1, `seat_hold:${screeningId}:${seatId}`, String(ownerId), ttl, String(prevOwner || ''));
  }
  const results = await pipeline.exec();

  // Kiểm tra ghế nào không lock được (đang bị giữ bởi người khác)
  const failed = results.map(([, val], idx) => ({ val, idx })).filter(({ val }) => val === 0);

  if (failed.length > 0) {
    const rb = redis.pipeline();
    results.forEach(([, val], idx) => {
      if (val === 1) {
        rb.eval(`
          if redis.call('GET', KEYS[1]) == ARGV[1] then
            return redis.call('DEL', KEYS[1])
          else return 0 end
        `, 1, `seat_hold:${screeningId}:${seatIds[idx]}`, String(ownerId));
      }
    });
    await rb.exec();
    return { success: false, conflictSeatId: seatIds[failed[0].idx] };
  }
  return { success: true };
}

// Giữ ghế tạm thời (Soft Hold)
async function softHoldSeats(screeningId, seatIds, clientSessionId) {
  if (!seatIds || seatIds.length === 0) return { success: true };
  if (seatIds.length > 8) return { success: false, message: 'Tối đa 8 ghế' };

  // Gọi holdSeats với TTL 5 phút
  const result = await holdSeats(screeningId, seatIds, clientSessionId, SOFT_HOLD_TTL);
  
  if (result.success) {
    // Cập nhật Set user_holds để track số lượng (giới hạn 8 ghế toàn hệ thống)
    // Để đơn giản, ta chỉ track số lượng theo lượt, nhưng đúng nhất là lưu vào Set
    const holdKey = `user_holds:${clientSessionId}`;
    const pipeline = redis.pipeline();
    for (const seatId of seatIds) {
      pipeline.sadd(holdKey, `${screeningId}:${seatId}`);
    }
    pipeline.expire(holdKey, SOFT_HOLD_TTL);
    await pipeline.exec();
    
    // Kiểm tra nếu vượt quá 8 (tính tổng số ghế đã hold)
    const totalHeld = await redis.scard(holdKey);
    if (totalHeld > 8) {
      // Rollback
      await releaseSeats(screeningId, seatIds, clientSessionId);
      await redis.del(holdKey); // Xóa set để an toàn
      return { success: false, message: 'Bạn chỉ được giữ tối đa 8 ghế cùng lúc' };
    }
  }

  return result;
}

// Giải phóng ghế
async function releaseSeats(screeningId, seatIds, ownerId = null) {
  if (!seatIds?.length) return;
  const pipeline = redis.pipeline();
  for (const seatId of seatIds) {
    if (ownerId) {
      pipeline.eval(`
        if redis.call('GET', KEYS[1]) == ARGV[1] then
          return redis.call('DEL', KEYS[1])
        else return 0 end
      `, 1, `seat_hold:${screeningId}:${seatId}`, ownerId);
    } else {
      pipeline.del(`seat_hold:${screeningId}:${seatId}`);
    }
  }
  await pipeline.exec();
}

// Booking lock (ngăn double-submit)
async function acquireBookingLock(userId) {
  return (await redis.set(`booking_lock:${userId}`, '1', 'NX', 'EX', BOOKING_LOCK_TTL)) === 'OK';
}
async function releaseBookingLock(userId) {
  await redis.del(`booking_lock:${userId}`);
}

/**
 * Tính tổng tiền booking
 * ScreeningSeatPrice dùng seat_type (không phải seat_id)
 * Giá = priceByType[seat.seat_type] ?? base_price * seat.price_modifier
 */
async function calculateTotal(screeningId, seatIds, fnbItems = []) {
  const screening = await db.Screening.findByPk(screeningId, { attributes: ['base_price'] });
  if (!screening) throw new Error('Suất chiếu không tồn tại');

  // Lấy giá theo seat_type
  const seatPrices = await db.ScreeningSeatPrice.findAll({
    where: { screening_id: screeningId },
  });
  const priceByType = Object.fromEntries(seatPrices.map((sp) => [sp.seat_type, parseFloat(sp.price)]));

  // Lấy thông tin từng ghế
  const seats = await db.Seat.findAll({ where: { id: { [Op.in]: seatIds } } });
  const basePrice = parseFloat(screening.base_price);

  let seat_total = 0;
  for (const seat of seats) {
    let fallbackModifier = 1.0;
    if (seat.seat_type === 'vip') fallbackModifier = 1.5;
    else if (seat.seat_type === 'couple') fallbackModifier = 2.5;

    const seatModifier = parseFloat(seat.price_modifier || 1);
    const finalModifier = seatModifier !== 1.0 ? seatModifier : fallbackModifier;

    const price = priceByType[seat.seat_type]
      ?? Math.round(basePrice * finalModifier);
    seat_total += price;
  }

  let fnb_total = 0;
  if (fnbItems.length) {
    const fnbIds = fnbItems.map((f) => f.fnb_id || f.fnb_item_id).filter(Boolean);
    if (fnbIds.length) {
      const fnbs = await db.FnbItem.findAll({ where: { id: { [Op.in]: fnbIds } }, attributes: ['id', 'price'] });
      const fnbMap = Object.fromEntries(fnbs.map((f) => [f.id, parseFloat(f.price)]));
      for (const item of fnbItems) {
        const fnbId = item.fnb_id || item.fnb_item_id;
        fnb_total += (fnbMap[fnbId] || 0) * (item.quantity || 1);
      }
    }
  }

  return { seat_total, fnb_total, grand_total: seat_total + fnb_total };
}

module.exports = { holdSeats, softHoldSeats, releaseSeats, acquireBookingLock, releaseBookingLock, calculateTotal };