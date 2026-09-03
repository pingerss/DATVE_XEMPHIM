'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await queryInterface.bulkDelete('seats', null, {});
    await queryInterface.bulkDelete('rooms', null, {});
    await queryInterface.bulkDelete('cinema_clusters', null, {});
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');

    await queryInterface.bulkInsert('cinema_clusters', [
      {
        id: 1,
        name: 'Cụm Rạp Hà Nội',
        slug: 'cum-rap-ha-noi',
        address: '191 Bà Triệu, Hai Bà Trưng',
        district: 'Hai Bà Trưng',
        city: 'Hà Nội',
        hotline: '19002224',
        lat: 21.0138,
        lng: 105.8484,
        amenities: JSON.stringify(['parking', 'food_court', 'elevator']),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 2,
        name: 'Cụm Rạp Hồ Chí Minh',
        slug: 'cum-rap-ho-chi-minh',
        address: '720A Điện Biên Phủ, Bình Thạnh',
        district: 'Bình Thạnh',
        city: 'TP. Hồ Chí Minh',
        hotline: '19006382',
        lat: 10.7950,
        lng: 106.7220,
        amenities: JSON.stringify(['parking', 'valet', 'food_court', 'atm']),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      }
    ], {});

    // Tạo phòng chiếu cho cụm 1 và cụm 2
    await queryInterface.bulkInsert('rooms', [
      {
        id: 1,
        cluster_id: 1,
        name: 'Phòng 1',
        type: '2D',
        total_rows: 10,
        total_cols: 12,
        is_active: true,
      },
      {
        id: 2,
        cluster_id: 1,
        name: 'Phòng IMAX',
        type: 'IMAX',
        total_rows: 12,
        total_cols: 18,
        is_active: true,
      },
      {
        id: 3,
        cluster_id: 2,
        name: 'Phòng 1 - Lotte',
        type: '2D',
        total_rows: 10,
        total_cols: 12,
        is_active: true,
      },
      {
        id: 4,
        cluster_id: 2,
        name: 'Phòng 2 - Lotte VIP',
        type: 'IMAX',
        total_rows: 12,
        total_cols: 18,
        is_active: true,
      },
    ], {});

    // Tạo ghế cho Phòng 1 (room_id: 1) và Phòng 1 - Lotte (room_id: 3)
    const seats = [];
    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    
    // Nạp ghế cho Phòng 1 (Hà Nội)
    for (const row of rows) {
      for (let col = 1; col <= 12; col++) {
        let seatType = 'standard';
        let priceModifier = 1.00;

        if (['G', 'H'].includes(row)) {
          seatType = 'vip';
          priceModifier = 1.50;
        } else if (['I', 'J'].includes(row) && col >= 5 && col <= 8) {
          seatType = 'couple';
          priceModifier = 2.00;
        }

        seats.push({
          room_id: 1,
          row_label: row,
          col_number: col,
          seat_type: seatType,
          price_modifier: priceModifier,
          is_active: true,
        });
      }
    }

    // Nạp ghế cho Phòng 1 - Lotte (TP. Hồ Chí Minh)
    for (const row of rows) {
      for (let col = 1; col <= 12; col++) {
        let seatType = 'standard';
        let priceModifier = 1.00;

        if (['G', 'H'].includes(row)) {
          seatType = 'vip';
          priceModifier = 1.50;
        } else if (['I', 'J'].includes(row) && col >= 5 && col <= 8) {
          seatType = 'couple';
          priceModifier = 2.00;
        }

        seats.push({
          room_id: 3,
          row_label: row,
          col_number: col,
          seat_type: seatType,
          price_modifier: priceModifier,
          is_active: true,
        });
      }
    }

    await queryInterface.bulkInsert('seats', seats, {});
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await queryInterface.bulkDelete('seats', null, {});
    await queryInterface.bulkDelete('rooms', null, {});
    await queryInterface.bulkDelete('cinema_clusters', null, {});
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');
  }
};