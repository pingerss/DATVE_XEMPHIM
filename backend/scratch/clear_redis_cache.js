const redis = require('../src/config/redis');

async function run() {
  try {
    await redis.del('seat_status:57');
    console.log('Cleared Redis cache key: seat_status:57');
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
