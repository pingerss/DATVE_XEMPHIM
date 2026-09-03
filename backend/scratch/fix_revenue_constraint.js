const db = require('../models');

async function run() {
  try {
    console.log('Altering unique constraint on revenue_daily_snapshots table...');
    
    // 1. Drop old constraint if exists
    try {
      await db.sequelize.query('ALTER TABLE revenue_daily_snapshots DROP INDEX unique_daily_snapshot');
      console.log('Successfully dropped old unique index.');
    } catch (e) {
      console.log('Old index might not exist or drop failed (non-critical):', e.message);
    }

    // 2. Add new unique index including cinema_id
    await db.sequelize.query(
      'ALTER TABLE revenue_daily_snapshots ADD UNIQUE INDEX unique_daily_snapshot (snapshot_date, cluster_id, movie_id, cinema_id)'
    );
    console.log('Successfully created new unique index containing cinema_id.');
    process.exit(0);
  } catch (err) {
    console.error('Failed to alter constraint:', err);
    process.exit(1);
  }
}

run();
