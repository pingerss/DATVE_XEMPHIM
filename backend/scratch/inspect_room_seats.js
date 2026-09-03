const db = require('../models');

async function run() {
  try {
    const screening = await db.Screening.findByPk(57);
    if (!screening) {
      console.log('Screening 57 not found');
      process.exit(1);
    }
    console.log('Screening 57:', screening.toJSON());

    const room = await db.Room.findByPk(screening.room_id);
    if (!room) {
      console.log(`Room with ID ${screening.room_id} not found`);
      process.exit(1);
    }
    console.log('Room:', room.toJSON());

    const seatsCount = await db.Seat.count({ where: { room_id: room.id } });
    console.log('Number of seats for this room in seats table:', seatsCount);

    const activeSeatsCount = await db.Seat.count({ where: { room_id: room.id, is_active: true } });
    console.log('Number of active seats for this room in seats table:', activeSeatsCount);

    const sampleSeats = await db.Seat.findAll({ where: { room_id: room.id }, limit: 5 });
    console.log('Sample seats:', sampleSeats.map(s => s.toJSON()));

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
