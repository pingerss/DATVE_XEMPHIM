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
    const [result] = await connection.execute(
      "UPDATE users SET role = 'customer' WHERE role = '' OR role IS NULL"
    );
    console.log('Update roles result:', result);
  } catch (error) {
    console.error('Error updating roles:', error);
  } finally {
    await connection.end();
  }
}

main();
