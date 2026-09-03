const db = require('../models');

async function run() {
  try {
    console.log('Seeding F&B items and combos...');

    const fnbData = [
      // 1. Bắp rang (Category ID: 1)
      {
        category_id: 1,
        name: 'Bắp Caramel (Lớn)',
        description: 'Bắp rang thơm lừng phủ lớp sốt caramel ngọt ngào, giòn rụm.',
        price: 65000,
        image_url: 'https://images.unsplash.com/photo-1578496781985-452d4a934d50?w=500&auto=format&fit=crop&q=80',
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 1
      },
      {
        category_id: 1,
        name: 'Bắp Phô Mai (Lớn)',
        description: 'Bắp rang nóng hổi lắc đều bột phô mai mặn ngọt đậm đà vị phô mai đặc trưng.',
        price: 65000,
        image_url: 'https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?w=500&auto=format&fit=crop&q=80',
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 2
      },
      {
        category_id: 1,
        name: 'Bắp Ngọt truyền thống (Lớn)',
        description: 'Bắp rang ngọt truyền thống, giòn ngon chuẩn vị rạp chiếu phim.',
        price: 55000,
        image_url: 'https://images.unsplash.com/photo-1513135557534-682d53fd7046?w=500&auto=format&fit=crop&q=80',
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 3
      },

      // 2. Nước uống (Category ID: 2)
      {
        category_id: 2,
        name: 'Coca-Cola (Lớn)',
        description: 'Nước ngọt có ga Coca-Cola sảng khoái mát lạnh cốc lớn 32oz.',
        price: 35000,
        image_url: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=500&auto=format&fit=crop&q=80',
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 4
      },
      {
        category_id: 2,
        name: 'Sprite (Lớn)',
        description: 'Nước ngọt vị chanh tươi mát Sprite cốc lớn 32oz.',
        price: 35000,
        image_url: 'https://images.unsplash.com/photo-1625938146369-adc83368bda7?w=500&auto=format&fit=crop&q=80',
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 5
      },

      // 3. Combo (Category ID: 3)
      {
        category_id: 3,
        name: 'Single Combo (1 Bắp + 1 Nước)',
        description: 'Combo tiết kiệm cho 1 người: 1 Bắp ngọt lớn + 1 Nước ngọt lớn (Tùy chọn vị bắp & nước khi nhận tại quầy).',
        price: 85000,
        image_url: 'https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=500&auto=format&fit=crop&q=80',
        is_combo: true,
        is_featured: true,
        is_active: true,
        sort_order: 6
      },
      {
        category_id: 3,
        name: 'Double Combo (1 Bắp + 2 Nước)',
        description: 'Combo hoàn hảo cho cặp đôi: 1 Bắp ngọt lớn + 2 Nước ngọt lớn tiện lợi, siêu tiết kiệm.',
        price: 115000,
        image_url: 'https://images.unsplash.com/photo-1518834107812-67b0b7c58434?w=500&auto=format&fit=crop&q=80',
        is_combo: true,
        is_featured: true,
        is_active: true,
        sort_order: 7
      },
      {
        category_id: 3,
        name: 'Family Combo (2 Bắp + 2 Nước + 1 Snack)',
        description: 'Combo ngập tràn cho nhóm bạn/gia đình: 2 Bắp ngọt lớn + 2 Nước ngọt lớn + 1 phần khoai tây chiên giòn.',
        price: 165000,
        image_url: 'https://images.unsplash.com/photo-1572111504021-40afd3388313?w=500&auto=format&fit=crop&q=80',
        is_combo: true,
        is_featured: true,
        is_active: true,
        sort_order: 8
      },

      // 4. Đồ ăn nhẹ (Category ID: 4)
      {
        category_id: 4,
        name: 'Hotdog xúc xích Đức',
        description: 'Bánh mì kẹp xúc xích xông khói kiểu Đức rưới tương cà và mù tạt thơm nức.',
        price: 50000,
        image_url: 'https://images.unsplash.com/photo-1619740455993-9e612b1af08a?w=500&auto=format&fit=crop&q=80',
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 9
      },
      {
        category_id: 4,
        name: 'Khoai tây chiên giòn',
        description: 'Khoai tây cắt múi chiên giòn rụm bên ngoài, bùi mịn bên trong.',
        price: 45000,
        image_url: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=500&auto=format&fit=crop&q=80',
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 10
      }
    ];

    for (const item of fnbData) {
      const [record, created] = await db.FnbItem.findOrCreate({
        where: { name: item.name },
        defaults: item
      });
      if (created) {
        console.log(`Created F&B item: ${item.name}`);
      } else {
        await record.update(item);
        console.log(`Updated F&B item: ${item.name}`);
      }
    }

    console.log('F&B seeding completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding F&B items:', err);
    process.exit(1);
  }
}

run();
