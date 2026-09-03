const db = require('../models');

async function run() {
  try {
    const affected = await db.Movie.update(
      { status: 'now_showing' },
      { where: { id: 10 } }
    );
    console.log(`Updated status of Minions movie. Rows affected: ${affected}`);
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
