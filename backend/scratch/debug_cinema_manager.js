const db = require('../models');

async function run() {
  try {
    const user = await db.User.findOne({ where: { email: 'manager.cinema.hanoi@cinema.vn' } });
    if (!user) {
      console.log('User not found!');
      process.exit(1);
    }
    console.log('User:', user.toJSON());

    const assignments = await db.CinemaManagerAssignment.findAll({
      where: { user_id: user.id },
      include: [{ model: db.Cinema, as: 'cinema' }]
    });

    console.log('Assignments count:', assignments.length);
    for (const a of assignments) {
      console.log('Assignment:', {
        id: a.id,
        user_id: a.user_id,
        cinema_id: a.cinema_id,
        is_active: a.is_active,
        cinema: a.cinema ? {
          id: a.cinema.id,
          name: a.cinema.name,
          is_active: a.cinema.is_active
        } : null
      });

      if (a.cinema) {
        const rooms = await db.Room.findAll({ where: { cinema_id: a.cinema.id } });
        console.log(`Rooms for cinema ${a.cinema.id} (${a.cinema.name}):`);
        rooms.forEach(r => console.log(` - Room: ${r.name}, type: ${r.type}, is_active: ${r.is_active}`));
      }
    }
    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();
