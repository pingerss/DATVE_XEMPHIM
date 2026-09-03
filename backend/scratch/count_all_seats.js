const db = require('../models');

async function run() {
  try {
    const rooms = await db.Room.findAll({
      include: [{ model: db.Cinema, as: 'cinema' }]
    });
    console.log('--- SEATS COUNT PER ROOM ---');
    for (const r of rooms) {
      const count = await db.Seat.count({ where: { room_id: r.id } });
      console.log(`Room ID: ${r.id}, Name: ${r.name}, Cinema: ${r.cinema?.name || 'Unknown'}, Seats count: ${count}`);
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
