const cron = require('node-cron');
const { Op } = require('sequelize');
const db = require('../../models');
const redis = require('../config/redis');

// Chạy mỗi 2 phút
cron.schedule('*/2 * * * *', async () => {
  try {
    const expired = await db.Booking.findAll({
      where: { status: 'pending', expires_at: { [Op.lt]: new Date() } },
      include: [{ model: db.Ticket, as: 'tickets', attributes: ['seat_id'] }],
    });

    for (const booking of expired) {
      const seatIds = (booking.tickets || []).map((t) => t.seat_id);
      const pipeline = redis.pipeline();
      for (const seatId of seatIds) {
        pipeline.del(`seat_hold:${booking.screening_id}:${seatId}`);
      }
      pipeline.del(`booking_session:${booking.id}`);
      pipeline.del(`seat_status:${booking.screening_id}`);
      await pipeline.exec();

      const t = await db.sequelize.transaction();
      try {
        await booking.update({ status: 'expired', cancelled_at: new Date() }, { transaction: t });
        await db.Ticket.update({ status: 'cancelled' }, { where: { booking_id: booking.id }, transaction: t });

        // [Fix 6] Hoàn lại lượt dùng voucher khuyến mãi khi booking hết hạn
        if (db.BookingPromotion && db.Promotion) {
          const bookingPromos = await db.BookingPromotion.findAll({ where: { booking_id: booking.id }, transaction: t });
          for (const bp of bookingPromos) {
            const promo = await db.Promotion.findByPk(bp.promotion_id, { transaction: t });
            if (promo && promo.used_count > 0) {
              await promo.decrement('used_count', { by: 1, transaction: t });
            }
            if (db.PromotionUsage) {
              await db.PromotionUsage.destroy({ where: { booking_id: booking.id, promotion_id: bp.promotion_id }, transaction: t });
            }
          }
        }

        // [Fix 5] Hoàn trả lại điểm tích lũy đã tạm giữ cho đơn hàng hết hạn
        if (booking.user_id && db.PointTransaction && db.Member) {
          const pointTx = await db.PointTransaction.findOne({
            where: { booking_id: booking.id, reason: 'promo_redeem' },
            transaction: t,
          });
          if (pointTx) {
            const pointsToRefund = Math.abs(pointTx.points_delta);
            const member = await db.Member.findOne({ where: { user_id: booking.user_id }, transaction: t });
            if (member) {
              const newBal = member.points + pointsToRefund;
              await member.update({ points: newBal }, { transaction: t });
              await db.PointTransaction.create({
                user_id: booking.user_id,
                booking_id: booking.id,
                points_delta: pointsToRefund,
                balance_after: newBal,
                reason: 'booking_expired',
                note: `Hoàn trả điểm do đơn hàng ${booking.booking_code} hết hạn thanh toán`,
              }, { transaction: t });
            }
          }
        }

        await t.commit();
        console.log(` Booking #${booking.id} expired — released seats, restored vouchers & points`);
      } catch (err) {
        await t.rollback();
        console.error(`Error expiring booking #${booking.id}:`, err.message);
      }
    }
  } catch (err) {
    console.error('Cron expire booking error:', err.message);
  }
});