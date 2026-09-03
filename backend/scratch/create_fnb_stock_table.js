const db = require('../models');

async function run() {
  try {
    // 1. Tạo bảng cinema_fnb_stocks
    await db.sequelize.query(`
      CREATE TABLE IF NOT EXISTS cinema_fnb_stocks (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        cinema_id INT UNSIGNED NOT NULL,
        fnb_item_id INT UNSIGNED NOT NULL,
        stock_quantity INT NOT NULL DEFAULT 100,
        is_active TINYINT(1) DEFAULT 1,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        UNIQUE KEY unique_cinema_fnb (cinema_id, fnb_item_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    console.log('Created table cinema_fnb_stocks successfully!');

    // 2. Load các rạp và các món F&B hiện tại
    const cinemas = await db.Cinema.findAll();
    const fnbItems = await db.FnbItem.findAll();

    console.log(`Seeding stock: ${cinemas.length} cinemas, ${fnbItems.length} F&B items...`);

    let count = 0;
    for (const c of cinemas) {
      for (const f of fnbItems) {
        const [stock, created] = await db.CinemaFnbStock.findOrCreate({
          where: { cinema_id: c.id, fnb_item_id: f.id },
          defaults: {
            cinema_id: c.id,
            fnb_item_id: f.id,
            stock_quantity: 100,
            is_active: true
          }
        });
        if (created) count++;
      }
    }

    console.log(`Successfully seeded ${count} cinema stock records!`);
    process.exit(0);
  } catch (err) {
    console.error('Error creating stock table:', err);
    process.exit(1);
  }
}

run();
