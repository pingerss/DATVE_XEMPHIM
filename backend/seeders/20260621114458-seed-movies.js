'use strict';

module.exports = {
  async up(queryInterface) {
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

    // Seed suất chiếu mẫu cho phim 1 tại phòng 1
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(10, 0, 0, 0);

    const showtime2 = new Date(tomorrow);
    showtime2.setHours(14, 0, 0, 0);

    const showtime3 = new Date(tomorrow);
    showtime3.setHours(19, 30, 0, 0);

    const endtime1 = new Date(tomorrow);
    endtime1.setHours(13, 1, 0, 0);

    const endtime2 = new Date(tomorrow);
    endtime2.setHours(17, 1, 0, 0);

    const endtime3 = new Date(tomorrow);
    endtime3.setHours(22, 31, 0, 0);

    await queryInterface.bulkInsert('screenings', [
      {
        movie_id: 1,
        room_id: 1,
        start_time: tomorrow,
        end_time: endtime1,
        base_price: 100000,
        is_last_minute_deal: false,
        status: 'scheduled',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        movie_id: 1,
        room_id: 1,
        start_time: showtime2,
        end_time: endtime2,
        base_price: 120000,
        is_last_minute_deal: false,
        status: 'scheduled',
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        movie_id: 2,
        room_id: 2,
        start_time: showtime3,
        end_time: endtime3,
        base_price: 150000,
        is_last_minute_deal: false,
        status: 'scheduled',
        created_at: new Date(),
        updated_at: new Date(),
      },
    ], {});
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('screenings', null, {});
    await queryInterface.bulkDelete('fnb_items', null, {});
    await queryInterface.bulkDelete('fnb_categories', null, {});
    await queryInterface.bulkDelete('movies', null, {});
  }
};