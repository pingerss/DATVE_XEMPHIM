'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.bulkInsert('cinema_clusters', [
      {
        id: 1,
        name: 'CGV Vincom Center Bà Triệu',
        slug: 'cgv-vincom-center-ba-trieu',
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
        name: 'Lotte Cinema Landmark 81',
        slug: 'lotte-cinema-landmark-81',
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

    // Tạo phòng chiếu cho cụm 1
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
    ], {});

    // Tạo ghế cho Phòng 1 (10 hàng x 12 cột = 120 ghế)
    const seats = [];
    const rows = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
    for (const row of rows) {
      for (let col = 1; col <= 12; col++) {
        // Hàng G, H = VIP | Hàng I, J cột 5-8 = Couple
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
    await queryInterface.bulkInsert('seats', seats, {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('seats', null, {});
    await queryInterface.bulkDelete('rooms', null, {});
    await queryInterface.bulkDelete('cinema_clusters', null, {});
  }
};