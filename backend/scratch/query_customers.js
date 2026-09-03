const mysql = require('mysql2/promise');
require('dotenv').config();

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'cinema_db'
  });

  try {
    const [movies] = await connection.execute("SELECT id, title, slug FROM movies WHERE title LIKE '%Dream%' OR title LIKE '%MyGO%'");
    console.log('--- MOVIES ---');
    console.log(movies);

    if (movies.length > 0) {
      const movieIds = movies.map(m => m.id).join(',');
      const [screenings] = await connection.execute(`
        SELECT s.id, s.movie_id, s.room_id, s.start_time, s.end_time, s.status, r.name as room_name, r.cinema_id
        FROM screenings s
        JOIN rooms r ON s.room_id = r.id
        WHERE s.movie_id IN (${movieIds})
      `);
      console.log('--- SCREENINGS ---');
      console.log(screenings);
    }
  } catch (error) {
    console.error('Error:', error);
  } finally {
    await connection.end();
  }
}

main();
