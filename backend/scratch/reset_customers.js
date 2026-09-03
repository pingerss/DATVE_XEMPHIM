const db = require('../models');

async function run() {
  try {
    const customers = await db.User.findAll({ where: { role: 'customer' } });
    console.log(`Found ${customers.length} customer accounts.`);
    for (const c of customers) {
      c.password_hash = 'password123'; // model hook will hash it once
      await c.save();
      console.log(`Updated password for customer: ${c.email}`);
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
