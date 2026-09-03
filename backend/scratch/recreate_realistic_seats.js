const db = require('../models');

async function run() {
  try {
    // 1. Cấu hình các phòng mong muốn
    const configurations = [
      {
        id: 2, // Phòng IMAX
        name: 'Phòng IMAX',
        total_rows: 10,
        total_cols: 14,
        vipRows: ['G', 'H', 'I'],
        allVip: false
      },
      {
        id: 4, // Phòng 2 - Lotte VIP
        name: 'Phòng 2 - Lotte VIP',
        total_rows: 5,
        total_cols: 8,
        vipRows: [],
        allVip: true // Phòng VIP thực tế thì tất cả ghế đều là VIP
      }
    ];

    for (const config of configurations) {
      console.log(`\nRecreating seats for ${config.name}...`);
      
      // Cập nhật thông số hàng cột của phòng
      await db.Room.update(
        {
          total_rows: config.total_rows,
          total_cols: config.total_cols
        },
        { where: { id: config.id } }
      );

      // Xóa ghế cũ
      await db.Seat.destroy({ where: { room_id: config.id } });
      console.log(`Deleted old seats for Room ID ${config.id}`);

      // Tạo danh sách ghế mới thực tế
      const seats = [];
      const rows = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').slice(0, config.total_rows);
      for (const row of rows) {
        for (let col = 1; col <= config.total_cols; col++) {
          let seatType = 'standard';
          if (config.allVip) {
            seatType = 'vip';
          } else if (config.vipRows.includes(row)) {
            // Hàng VIP ở giữa phòng, chừa cột bìa ra làm hàng standard
            if (col > 1 && col < config.total_cols) {
              seatType = 'vip';
            }
          }
          seats.push({
            room_id: config.id,
            row_label: row,
            col_number: col,
            seat_type: seatType,
            is_active: true
          });
        }
      }

      if (seats.length > 0) {
        await db.Seat.bulkCreate(seats);
        console.log(`Generated ${seats.length} realistic seats for Room ID ${config.id}.`);
      }
    }

    console.log('\nRealistic seat recreation completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error recreating realistic seats:', err);
    process.exit(1);
  }
}

run();
