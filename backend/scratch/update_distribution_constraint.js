const db = require('../models');

async function run() {
  try {
    console.log('Connecting to database...');
    await db.sequelize.authenticate();
    console.log('Connected.');

    console.log('Creating idx_movie_id to support foreign key constraint...');
    try {
      await db.sequelize.query('CREATE INDEX idx_movie_id ON movie_distribution (movie_id)');
      console.log('Created idx_movie_id.');
    } catch (e) {
      console.log('Index idx_movie_id might already exist:', e.message);
    }

    console.log('Attempting to drop unique_movie_cluster again...');
    try {
      await db.sequelize.query('ALTER TABLE movie_distribution DROP INDEX unique_movie_cluster');
      console.log('Successfully dropped unique_movie_cluster!');
    } catch (e) {
      try {
        await db.sequelize.query('ALTER TABLE movie_distribution DROP KEY unique_movie_cluster');
        console.log('Successfully dropped key unique_movie_cluster!');
      } catch (err) {
        console.error('Failed to drop unique_movie_cluster:', err.message);
      }
    }

  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    process.exit();
  }
}

run();
