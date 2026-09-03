const db = require('../models');

async function run() {
  try {
    console.log('Connecting to database...');
    await db.sequelize.authenticate();
    console.log('Database connected successfully!');

    // 1. Rename clusters
    // Cluster 1 (Hà Nội) -> Cụm Rạp Hà Nội
    const c1 = await db.CinemaCluster.findByPk(1);
    if (c1) {
      console.log('Updating Cluster 1 name...');
      await c1.update({
        name: 'Cụm Rạp Hà Nội',
        slug: 'cum-rap-ha-noi'
      });
      console.log('Cluster 1 updated!');
    }

    // Cluster 2 (TP. Hồ Chí Minh) -> Cụm Rạp Hồ Chí Minh
    const c2 = await db.CinemaCluster.findByPk(2);
    if (c2) {
      console.log('Updating Cluster 2 name...');
      await c2.update({
        name: 'Cụm Rạp Hồ Chí Minh',
        slug: 'cum-rap-ho-chi-minh'
      });
      console.log('Cluster 2 updated!');
    }

    // 2. Rename manager users' full_names to match the cluster names
    // Let's find all cluster managers
    const managers = await db.User.findAll({
      where: { role: 'cluster_manager' }
    });

    for (const m of managers) {
      // Find assignment
      const assign = await db.ClusterManagerAssignment.findOne({
        where: { user_id: m.id }
      });
      if (assign) {
        if (assign.cluster_id === 1) {
          console.log(`Updating manager ${m.email} full_name to 'Quản lý Cụm Hà Nội'...`);
          await m.update({ full_name: 'Quản lý Cụm Hà Nội' });
        } else if (assign.cluster_id === 2) {
          console.log(`Updating manager ${m.email} full_name to 'Quản lý Cụm Hồ Chí Minh'...`);
          await m.update({ full_name: 'Quản lý Cụm Hồ Chí Minh' });
        }
      }
    }

    console.log('All updates completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Error during database update:', err);
    process.exit(1);
  }
}

run();
