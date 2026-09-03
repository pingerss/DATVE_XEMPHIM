const db = require('../models');

async function run() {
  try {
    const affected = await db.Screening.update(
      {
        start_time: '2026-07-13 10:00:00',
        end_time: '2026-07-13 12:00:00'
      },
      { where: { id: 57 } }
    );
    console.log(`Updated screening time to future. Rows affected: ${affected}`);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
