const mysql = require('mysql2/promise');
require('dotenv').config();

async function test() {
  const hosts = ['127.0.0.1', 'localhost', '::1'];
  for (const host of hosts) {
    try {
      console.log(`Connecting to ${host}...`);
      const connection = await mysql.createConnection({
        host: host,
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
      });
      console.log(`✅ Success connecting to ${host}!`);
      const [rows] = await connection.query('SHOW DATABASES');
      console.log('Databases:', rows.map(r => r.Database));
      await connection.end();
      return;
    } catch (err) {
      console.error(`❌ Error connecting to ${host}:`, err.message);
    }
  }
}

test();
