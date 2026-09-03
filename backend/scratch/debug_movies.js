const db = require('../models');

async function run() {
  try {
    const movies = await db.Movie.findAll();
    console.log('--- ALL MOVIES ---');
    movies.forEach(m => {
      console.log(`- ID: ${m.id}, Title: ${m.title}, Status: ${m.status}, Release Date: ${m.release_date}`);
    });

    const dists = await db.MovieDistribution.findAll({
      include: [{ model: db.Movie, as: 'movie' }, { model: db.CinemaCluster, as: 'cluster' }]
    });
    console.log('\n--- ALL DISTRIBUTIONS ---');
    dists.forEach(d => {
      console.log(`- Dist ID: ${d.id}, Movie: ${d.movie?.title}, Cluster: ${d.cluster?.name}, Status: ${d.status}`);
    });

    const screenings = await db.Screening.findAll({
      include: [
        { model: db.Movie, as: 'movie' },
        { model: db.Room, as: 'room', include: [{ model: db.Cinema, as: 'cinema' }] }
      ]
    });
    console.log('\n--- ALL SCREENINGS ---');
    screenings.forEach(s => {
      console.log(`- Screening ID: ${s.id}, Movie: ${s.movie?.title}, Room: ${s.room?.name}, Cinema: ${s.room?.cinema?.name}, Start: ${s.start_time}`);
    });

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
