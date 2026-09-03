const db = require('../models');

async function run() {
  try {
    const list = await db.RevenueDailySnapshot.findAll({});
    console.log(`Current snapshots count: ${list.length}`);
    if (list.length > 0) {
      console.log(JSON.stringify(list.slice(0, 5), null, 2));
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
