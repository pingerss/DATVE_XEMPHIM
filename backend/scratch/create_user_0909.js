const db = require('../models');

async function run() {
  try {
    const email = 'duyphamkobiet0909@gmail.com';
    let user = await db.User.findOne({ where: { email } });
    if (user) {
      console.log(`User ${email} already exists.`);
    } else {
      user = await db.User.create({
        email,
        phone: '0909090909',
        full_name: 'Duy Phạm',
        password_hash: 'password123',
        role: 'customer',
        is_verified: true, // Mark verified directly so they can test immediately
        is_active: true
      });
      console.log(`Created user ${email} successfully!`);
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
