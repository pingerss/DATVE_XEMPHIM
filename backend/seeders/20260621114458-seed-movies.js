'use strict';

module.exports = {
  async up(queryInterface) {
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await queryInterface.bulkDelete('screenings', null, {});
    await queryInterface.bulkDelete('fnb_items', null, {});
    await queryInterface.bulkDelete('fnb_categories', null, {});
    await queryInterface.bulkDelete('movies', null, {});
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');

    await queryInterface.bulkInsert('movies', [
      {
        id: 1,
        title: 'Avengers: Endgame',
        title_en: 'Avengers: Endgame',
        slug: 'avengers-endgame',
        genre: 'Hành động',
        sub_genre: 'Khoa học viễn tưởng',
        duration_min: 181,
        description: 'Sau sự kiện Thanos xóa bỏ một nửa sinh vật trong vũ trụ, các Avengers còn lại phải tập hợp lại lần cuối để đảo ngược hành động của Thanos.',
        director: 'Anthony Russo, Joe Russo',
        actors: 'Robert Downey Jr., Chris Evans, Mark Ruffalo, Chris Hemsworth, Scarlett Johansson',
        country: 'Mỹ',
        language: 'Tiếng Anh',
        age_limit: 13,
        trailer_url: 'https://www.youtube.com/embed/TcMBFSGVi1c',
        poster_url: 'https://image.tmdb.org/t/p/w500/or06FN3Dka5tukK1e9sl16pB3iy.jpg',
        banner_url: 'https://image.tmdb.org/t/p/original/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg',
        imdb_rating: 8.4,
        avg_rating: 4.80,
        review_count: 0,
        status: 'now_showing',
        release_date: '2024-04-26',
        end_date: '2026-12-31',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 2,
        title: 'Dune: Phần Hai',
        title_en: 'Dune: Part Two',
        slug: 'dune-part-two',
        genre: 'Khoa học viễn tưởng',
        sub_genre: 'Phiêu lưu',
        duration_min: 167,
        description: 'Paul Atreides thống nhất với Chani và người Fremen trong khi lên con đường trả thù những kẻ đã hủy hoại gia đình anh.',
        director: 'Denis Villeneuve',
        actors: 'Timothée Chalamet, Zendaya, Rebecca Ferguson, Josh Brolin',
        country: 'Mỹ',
        language: 'Tiếng Anh',
        age_limit: 13,
        trailer_url: 'https://www.youtube.com/embed/Way9Dexny3w',
        poster_url: 'https://image.tmdb.org/t/p/w500/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg',
        banner_url: 'https://image.tmdb.org/t/p/original/xOMo8BRK7PfcJv9JCnx7s5hj0PX.jpg',
        imdb_rating: 8.5,
        avg_rating: 4.70,
        review_count: 0,
        status: 'now_showing',
        release_date: '2024-03-01',
        end_date: '2026-12-31',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 3,
        title: 'Kẻ Trộm Mặt Trăng 4',
        title_en: 'Despicable Me 4',
        slug: 'despicable-me-4',
        genre: 'Hoạt hình',
        sub_genre: 'Hài hước',
        duration_min: 95,
        description: 'Gru và gia đình phải đối mặt với một mối đe dọa mới đến từ một siêu ác nhân mới.',
        director: 'Chris Renaud',
        actors: 'Steve Carell, Kristen Wiig, Will Ferrell',
        country: 'Mỹ',
        language: 'Tiếng Việt (Lồng tiếng)',
        age_limit: 0,
        trailer_url: 'https://www.youtube.com/embed/PL5Gv-PqFm4',
        poster_url: 'https://image.tmdb.org/t/p/w500/wWba3TkfSRaHdBkfFRwM5FxNTVl.jpg',
        banner_url: 'https://image.tmdb.org/t/p/original/oBIQDKcqNxKckjugtmzpIIOgoc4.jpg',
        imdb_rating: 6.8,
        avg_rating: 4.20,
        review_count: 0,
        status: 'now_showing',
        release_date: '2024-07-03',
        end_date: '2026-12-31',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 4,
        title: 'Deadpool & Wolverine',
        title_en: 'Deadpool & Wolverine',
        slug: 'deadpool-and-wolverine',
        genre: 'Hành động',
        sub_genre: 'Hài hước',
        duration_min: 127,
        description: 'Deadpool và Wolverine phải hợp tác để bảo vệ đa vũ trụ khỏi một mối đe dọa cực kỳ nguy hiểm.',
        director: 'Shawn Levy',
        actors: 'Ryan Reynolds, Hugh Jackman',
        country: 'Mỹ',
        language: 'Tiếng Anh',
        age_limit: 18,
        trailer_url: 'https://www.youtube.com/embed/73_1biulkYk',
        poster_url: 'https://image.tmdb.org/t/p/w500/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
        banner_url: 'https://image.tmdb.org/t/p/original/yDHYTfA3R0jFYba16jBB1ef8oIt.jpg',
        imdb_rating: 7.8,
        avg_rating: 0,
        review_count: 0,
        status: 'coming_soon',
        release_date: '2026-07-26',
        end_date: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 5,
        title: 'Alien: Romulus',
        title_en: 'Alien: Romulus',
        slug: 'alien-romulus',
        genre: 'Kinh dị',
        sub_genre: 'Khoa học viễn tưởng',
        duration_min: 119,
        description: 'Một nhóm du hành không gian trên một trạm vũ trụ bị bỏ hoang phải đối mặt với hình thức sống đáng sợ nhất trong vũ trụ.',
        director: 'Fede Álvarez',
        actors: 'Cailee Spaeny, David Jonsson, Archie Renaux',
        country: 'Mỹ',
        language: 'Tiếng Anh',
        age_limit: 18,
        trailer_url: 'https://www.youtube.com/embed/x0OG0jLMBxs',
        poster_url: 'https://image.tmdb.org/t/p/w500/b33nnKl1GSFbao4l3fZDDqsMx0F.jpg',
        banner_url: 'https://image.tmdb.org/t/p/original/9SSEUrSqhljBMzRe4aBTh17LP9Q.jpg',
        imdb_rating: 7.3,
        avg_rating: 0,
        review_count: 0,
        status: 'coming_soon',
        release_date: '2026-08-16',
        end_date: null,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 6,
        title: 'Những Mảnh Ghép Cảm Xúc 2',
        title_en: 'Inside Out 2',
        slug: 'inside-out-2',
        genre: 'Hoạt hình',
        sub_genre: 'Gia đình, Phiêu lưu',
        duration_min: 96,
        description: 'Từng bước bước vào tuổi dậy thì, tâm trí Riley bất ngờ trải qua một cuộc nâng cấp lớn với sự xuất hiện của những Cảm xúc mới đầy rắc rối.',
        director: 'Kelsey Mann',
        actors: 'Amy Poehler, Maya Hawke, Kensington Tallman',
        country: 'Mỹ',
        language: 'Tiếng Việt (Lồng tiếng)',
        age_limit: 0,
        trailer_url: 'https://www.youtube.com/embed/LEjhY15eCx0',
        poster_url: 'https://image.tmdb.org/t/p/w500/vpnVM1BwYLdfuNWTX86Z6wZ58s3.jpg',
        banner_url: 'https://image.tmdb.org/t/p/original/stKGOmbu6uQA6G10j1nclv31UX5.jpg',
        imdb_rating: 7.7,
        avg_rating: 0,
        review_count: 0,
        status: 'now_showing',
        release_date: '2024-06-14',
        end_date: '2026-12-31',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 7,
        title: 'Oppenheimer',
        title_en: 'Oppenheimer',
        slug: 'oppenheimer',
        genre: 'Tiểu sử',
        sub_genre: 'Chính kịch, Lịch sử',
        duration_min: 180,
        description: 'Câu chuyện về nhà vật lý lý thuyết J. Robert Oppenheimer, người dẫn đầu dự án Manhattan chế tạo ra quả bom nguyên tử đầu tiên cho nhân loại.',
        director: 'Christopher Nolan',
        actors: 'Cillian Murphy, Emily Blunt, Matt Damon, Robert Downey Jr.',
        country: 'Mỹ',
        language: 'Tiếng Anh (Phụ đề)',
        age_limit: 18,
        trailer_url: 'https://www.youtube.com/embed/uYPbbEGmyGM',
        poster_url: 'https://image.tmdb.org/t/p/w500/8Gxv2wY4uvYirj79DSazZ5C6p2n.jpg',
        banner_url: 'https://image.tmdb.org/t/p/original/fm61vm105Zzb36oI6FTsq6eq30I.jpg',
        imdb_rating: 8.9,
        avg_rating: 0,
        review_count: 0,
        status: 'now_showing',
        release_date: '2023-07-21',
        end_date: '2026-12-31',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        id: 8,
        title: 'Người Nhện: Du Hành Vũ Trụ Nhện',
        title_en: 'Spider-Man: Across the Spider-Verse',
        slug: 'spider-man-across-the-spider-verse',
        genre: 'Hoạt hình',
        sub_genre: 'Hành động, Phiêu lưu',
        duration_min: 140,
        description: 'Miles Morales tái ngộ Gwen Stacy và dấn thân vào một cuộc phiêu lưu xuyên qua đa vũ trụ, nơi cậu gặp gỡ một liên minh Nhện chịu trách nhiệm bảo vệ sự tồn vong của thế giới.',
        director: 'Joaquim Dos Santos, Kemp Powers',
        actors: 'Shameik Moore, Hailee Steinfeld, Oscar Isaac',
        country: 'Mỹ',
        language: 'Tiếng Anh (Phụ đề)',
        age_limit: 13,
        trailer_url: 'https://www.youtube.com/embed/cqGjhVJWtEg',
        poster_url: 'https://image.tmdb.org/t/p/w500/8Vtbi7Su4o7n1Sxe8spnJj6146c.jpg',
        banner_url: 'https://image.tmdb.org/t/p/original/35vSD44x4Z4uCE99544N5w5GD7V.jpg',
        imdb_rating: 8.6,
        avg_rating: 0,
        review_count: 0,
        status: 'now_showing',
        release_date: '2023-06-02',
        end_date: '2026-12-31',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ], {});

    // Seed F&B Categories & Items
    await queryInterface.bulkInsert('fnb_categories', [
      { id: 1, name: 'Bắp rang', icon_url: null, sort_order: 1 },
      { id: 2, name: 'Nước uống', icon_url: null, sort_order: 2 },
      { id: 3, name: 'Combo', icon_url: null, sort_order: 3 },
      { id: 4, name: 'Đồ ăn nhẹ', icon_url: null, sort_order: 4 },
    ], {});

    await queryInterface.bulkInsert('fnb_items', [
      {
        category_id: 1,
        name: 'Bắp rang bơ size M',
        description: 'Bắp rang bơ thơm ngon cỡ vừa',
        price: 55000,
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 1,
      },
      {
        category_id: 1,
        name: 'Bắp rang bơ size L',
        description: 'Bắp rang bơ thơm ngon cỡ lớn',
        price: 75000,
        is_combo: false,
        is_featured: true,
        is_active: true,
        sort_order: 2,
      },
      {
        category_id: 2,
        name: 'Pepsi size M',
        description: 'Nước ngọt Pepsi lạnh size vừa',
        price: 40000,
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 1,
      },
      {
        category_id: 2,
        name: 'Pepsi size L',
        description: 'Nước ngọt Pepsi lạnh size lớn',
        price: 55000,
        is_combo: false,
        is_featured: false,
        is_active: true,
        sort_order: 2,
      },
      {
        category_id: 3,
        name: 'Combo 1 - Cặp đôi',
        description: '1 Bắp L + 2 Pepsi M',
        price: 139000,
        is_combo: true,
        is_featured: true,
        is_active: true,
        sort_order: 1,
      },
      {
        category_id: 3,
        name: 'Combo 2 - Gia đình',
        description: '2 Bắp L + 2 Pepsi L',
        price: 239000,
        is_combo: true,
        is_featured: true,
        is_active: true,
        sort_order: 2,
      },
    ], {});

    // Tạo danh sách screenings động cho 7 ngày tới
    const screenings = [];
    const movieIds = [1, 2, 3, 4, 5, 6, 7, 8];
    const roomIds = [1, 3]; // room 1 (Hà Nội), room 3 (TP. Hồ Chí Minh)

    for (let dayOffset = 0; dayOffset < 7; dayOffset++) {
      const date = new Date();
      date.setDate(date.getDate() + dayOffset);

      // Suất chiếu tại các mốc giờ: 10:00, 14:00, 18:00, 21:00
      const hours = [10, 14, 18, 21];
      
      hours.forEach((hour, idx) => {
        const movieId = movieIds[(dayOffset * hours.length + idx) % movieIds.length];
        
        roomIds.forEach((roomId) => {
          const startTime = new Date(date);
          startTime.setHours(hour, 0, 0, 0);

          const endTime = new Date(startTime);
          endTime.setHours(hour + 2, 30, 0, 0);

          screenings.push({
            movie_id: movieId,
            room_id: roomId,
            start_time: startTime,
            end_time: endTime,
            base_price: hour >= 18 ? 120000 : 100000,
            is_last_minute_deal: false,
            status: 'scheduled',
            created_at: new Date(),
            updated_at: new Date(),
          });
        });
      });
    }

    await queryInterface.bulkInsert('screenings', screenings, {});
  },

  async down(queryInterface) {
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 0;');
    await queryInterface.bulkDelete('screenings', null, {});
    await queryInterface.bulkDelete('fnb_items', null, {});
    await queryInterface.bulkDelete('fnb_categories', null, {});
    await queryInterface.bulkDelete('movies', null, {});
    await queryInterface.sequelize.query('SET FOREIGN_KEY_CHECKS = 1;');
  }
};