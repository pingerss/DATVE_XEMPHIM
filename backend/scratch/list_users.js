const db = require('../models');

async function run() {
  try {
    const users = await db.User.findAll();
    console.log('Total users:', users.length);
    users.forEach(u => {
      console.log(` - User ID: ${u.id}, email: ${u.email}, role: ${u.role}, is_active: ${u.is_active}, is_verified: ${u.is_verified}`);
    });
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
