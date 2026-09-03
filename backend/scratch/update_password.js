const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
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
    const passwordHash = await bcrypt.hash('password123', 12);
    const [result] = await connection.execute(
      "UPDATE users SET password_hash = ? WHERE email = 'duyphamkobiet0909@gmail.com'",
      [passwordHash]
    );
    console.log('Update password result:', result);
  } catch (error) {
    console.error('Error updating password:', error);
  } finally {
    await connection.end();
  }
}

main();
