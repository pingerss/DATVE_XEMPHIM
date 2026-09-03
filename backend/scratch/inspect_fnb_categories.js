const db = require('../models');

async function run() {
  try {
    const cats = await db.FnbCategory.findAll();
    console.log('FnbCategory count:', cats.length);
    cats.forEach(c => {
      console.log(`- ID: ${c.id}, Name: ${c.name}, Slug: ${c.slug}`);
    });
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
