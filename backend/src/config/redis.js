const Redis = require('ioredis');
require('dotenv').config();

const isUpstash = process.env.REDIS_HOST?.includes('upstash');

const redis = new Redis({
  host: process.env.REDIS_HOST,
  port: parseInt(process.env.REDIS_PORT) || 6379,
  password: process.env.REDIS_PASSWORD,
  db: parseInt(process.env.REDIS_DB) || 0,
  // TLS bắt buộc cho Upstash
  tls: isUpstash ? {} : undefined,
  // Tự reconnect khi bị ECONNRESET (Upstash ngắt idle)
  retryStrategy: (times) => {
    if (times > 10) {
      console.error('[Redis] Đã thử kết nối lại 10 lần, dừng lại');
      return null;
    }
    const delay = Math.min(times * 300, 3000); // tối đa 3 giây
    console.log(`[Redis] Đang thử kết nối lại lần ${times} sau ${delay}ms...`);
    return delay;
  },
  // Tự động reconnect khi gặp ECONNRESET
  reconnectOnError: (err) => {
    const targetErrors = ['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT'];
    return targetErrors.some((e) => err.message.includes(e));
  },
  // Giữ kết nối sống (ping Upstash mỗi 60s để tránh bị ngắt)
  keepAlive: 60000,
  // Không throw khi offline — queue lại commands
  enableOfflineQueue: true,
  connectTimeout: 10000,
  commandTimeout: 5000,
  lazyConnect: false,
  maxRetriesPerRequest: 3,
});

redis.on('connect', () => console.log('[Redis]  Kết nối thành công'));
redis.on('ready', () => console.log('[Redis]  Sẵn sàng nhận lệnh'));
redis.on('error', (err) => {
  // ECONNRESET là bình thường với Upstash (idle timeout), không log spam
  if (!err.message?.includes('ECONNRESET')) {
    console.error('[Redis]  Lỗi:', err.message);
  }
});
redis.on('reconnecting', (delay) => console.log(`[Redis]  Đang kết nối lại sau ${delay}ms...`));
redis.on('close', () => console.log('[Redis] 🔌 Kết nối đóng'));

module.exports = redis;
