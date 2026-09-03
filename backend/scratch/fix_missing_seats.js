const db = require('../models');

async function run() {
  try {
    const rooms = await db.Room.findAll();
    console.log('Inspecting rooms for missing seats...');
    for (const r of rooms) {
      const count = await db.Seat.count({ where: { room_id: r.id } });
      if (count === 0) {
        console.log(`Room ID ${r.id} (${r.name}) has 0 seats. Generating seats...`);
        const seats = [];
        const rows = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').slice(0, r.total_rows);
        for (const row of rows) {
          for (let col = 1; col <= r.total_cols; col++) {
            let seatType = 'standard';
            if (row >= 'G' && row <= 'J') seatType = 'vip';
            if (col === 1 || col === r.total_cols) seatType = 'standard';
            seats.push({
              room_id: r.id,
              row_label: row,
              col_number: col,
              seat_type: seatType,
              is_active: true
            });
          }
        }
        if (seats.length > 0) {
          await db.Seat.bulkCreate(seats);
          console.log(`Generated ${seats.length} seats for Room ID ${r.id} (${r.name}).`);
        }
      }
    }
    console.log('Seat generation completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error generating seats:', err);
    process.exit(1);
  }
}

run();
