const db = require('../models');

const PROVINCES = [
  {
    code: 'hanoi',
    clusterName: 'Cụm Rạp Hà Nội',
    cinemaName: 'CGV Vincom Bà Triệu',
    city: 'Hà Nội',
    address: '191 Bà Triệu, Hai Bà Trưng',
    district: 'Hai Bà Trưng',
    lat: 21.0138,
    lng: 105.8484,
    phonePrefix: '091'
  },
  {
    code: 'hcm',
    clusterName: 'Cụm Rạp Hồ Chí Minh',
    cinemaName: 'Lotte Landmark 81',
    city: 'TP. Hồ Chí Minh',
    address: '720A Điện Biên Phủ, Bình Thạnh',
    district: 'Bình Thạnh',
    lat: 10.7950,
    lng: 106.7220,
    phonePrefix: '092'
  },
  {
    code: 'danang',
    clusterName: 'Cụm Rạp Đà Nẵng',
    cinemaName: 'CGV Vincom Đà Nẵng',
    city: 'Đà Nẵng',
    address: '910A Ngô Quyền, Sơn Trà',
    district: 'Sơn Trà',
    lat: 16.0718,
    lng: 108.2329,
    phonePrefix: '093'
  },
  {
    code: 'haiphong',
    clusterName: 'Cụm Rạp Hải Phòng',
    cinemaName: 'CGV Imperia Hải Phòng',
    city: 'Hải Phòng',
    address: 'KĐT Vinhomes Imperia, Hồng Bàng',
    district: 'Hồng Bàng',
    lat: 20.8651,
    lng: 106.6838,
    phonePrefix: '094'
  },
  {
    code: 'cantho',
    clusterName: 'Cụm Rạp Cần Thơ',
    cinemaName: 'Lotte Ninh Kiều Cần Thơ',
    city: 'Cần Thơ',
    address: '84 Mậu Thân, Ninh Kiều',
    district: 'Ninh Kiều',
    lat: 10.0384,
    lng: 105.7876,
    phonePrefix: '095'
  },
  {
    code: 'nhatrang',
    clusterName: 'Cụm Rạp Khánh Hòa',
    cinemaName: 'Lotte Nha Trang Trần Phú',
    city: 'Khánh Hòa',
    address: '58 Trần Phú, Nha Trang',
    district: 'Nha Trang',
    lat: 12.2451,
    lng: 109.1942,
    phonePrefix: '096'
  },
  {
    code: 'hue',
    clusterName: 'Cụm Rạp Thừa Thiên Huế',
    cinemaName: 'BHD Star Vincom Huế',
    city: 'Thừa Thiên Huế',
    address: '50A Hùng Vương, Phú Nhuận',
    district: 'Phú Nhuận',
    lat: 16.4674,
    lng: 107.5905,
    phonePrefix: '097'
  },
  {
    code: 'vungtau',
    clusterName: 'Cụm Rạp Bà Rịa Vũng Tàu',
    cinemaName: 'Lotte Vũng Tàu',
    city: 'Bà Rịa - Vũng Tàu',
    address: 'Đường Thi Sách, Phường 8',
    district: 'Vũng Tàu',
    lat: 10.3575,
    lng: 107.1121,
    phonePrefix: '098'
  },
  {
    code: 'bienhoa',
    clusterName: 'Cụm Rạp Đồng Nai',
    cinemaName: 'CGV Pegasus Biên Hòa',
    city: 'Đồng Nai',
    address: '53-55 Võ Thị Sáu, Biên Hòa',
    district: 'Biên Hòa',
    lat: 10.9575,
    lng: 106.8184,
    phonePrefix: '099'
  },
  {
    code: 'bmt',
    clusterName: 'Cụm Rạp Đắk Lắk',
    cinemaName: 'CGV Ban Me Thuot',
    city: 'Đắk Lắk',
    address: '71 Nguyễn Tất Thành, Buôn Ma Thuột',
    district: 'Buôn Ma Thuột',
    lat: 12.6841,
    lng: 108.0537,
    phonePrefix: '088'
  }
];

async function run() {
  try {
    console.log('Connecting to database...');
    await db.sequelize.authenticate();
    console.log('Database connected successfully!');

    for (let i = 0; i < PROVINCES.length; i++) {
      const p = PROVINCES[i];
      console.log(`\n--- Processing: ${p.city} ---`);

      // 1. Find or create Cluster
      let [cluster, clusterCreated] = await db.CinemaCluster.findOrCreate({
        where: { city: p.city },
        defaults: {
          name: p.clusterName,
          slug: `cum-rap-${p.code}`,
          address: p.address,
          district: p.district,
          city: p.city,
          hotline: '1900xxxx',
          lat: p.lat,
          lng: p.lng,
          amenities: JSON.stringify(['parking', 'food_court']),
          is_active: true
        }
      });

      if (!clusterCreated) {
        // Update cluster name and slug to ensure consistency
        await cluster.update({
          name: p.clusterName,
          slug: `cum-rap-${p.code}`
        });
        console.log(`Cluster already existed. Updated name to "${p.clusterName}"`);
      } else {
        console.log(`Cluster "${p.clusterName}" created with ID: ${cluster.id}`);
      }

      // 2. Find or create Cinema under this Cluster
      let cinema = await db.Cinema.findOne({ where: { cluster_id: cluster.id } });
      if (!cinema) {
        cinema = await db.Cinema.create({
          cluster_id: cluster.id,
          name: p.cinemaName,
          slug: `${p.code}-cinema-main`,
          address: p.address,
          district: p.district,
          city: p.city,
          hotline: '1900xxxx',
          is_active: true
        });
        console.log(`Cinema "${p.cinemaName}" created under cluster ${cluster.id}`);
      } else {
        await cinema.update({
          name: p.cinemaName
        });
        console.log(`Cinema already existed. Updated name to "${p.cinemaName}"`);
      }

      // 3. Find or create Cluster Manager User
      const clusterManagerEmail = `manager.cluster.${p.code}@cinema.vn`;
      let [clusterManager, cmCreated] = await db.User.findOrCreate({
        where: { email: clusterManagerEmail },
        defaults: {
          email: clusterManagerEmail,
          phone: `${p.phonePrefix}0000001`,
          full_name: `Quản lý Cụm ${p.city}`,
          password_hash: 'password123', // hook hashes it
          role: 'cluster_manager',
          oauth_provider: 'local',
          is_active: true,
          is_verified: true
        }
      });

      if (cmCreated) {
        console.log(`Cluster Manager "${clusterManagerEmail}" created.`);
      } else {
        clusterManager.password_hash = 'password123';
        clusterManager.phone = `${p.phonePrefix}0000001`;
        clusterManager.full_name = `Quản lý Cụm ${p.city}`;
        await clusterManager.save();
        console.log(`Cluster Manager "${clusterManagerEmail}" already existed, password reset.`);
      }

      // Link Cluster Manager to Cluster
      const [cmAssignment, cmaCreated] = await db.ClusterManagerAssignment.findOrCreate({
        where: { user_id: clusterManager.id },
        defaults: {
          user_id: clusterManager.id,
          cluster_id: cluster.id,
          is_active: true
        }
      });

      if (!cmaCreated) {
        await cmAssignment.update({ cluster_id: cluster.id, is_active: true });
        console.log(`Cluster Manager Assignment updated for cluster ${cluster.id}.`);
      } else {
        console.log(`Cluster Manager Assignment created.`);
      }

      // 4. Find or create Cinema Manager User
      const cinemaManagerEmail = `manager.cinema.${p.code}@cinema.vn`;
      let [cinemaManager, cinmCreated] = await db.User.findOrCreate({
        where: { email: cinemaManagerEmail },
        defaults: {
          email: cinemaManagerEmail,
          phone: `${p.phonePrefix}0000002`,
          full_name: `Quản lý Rạp ${p.cinemaName}`,
          password_hash: 'password123', // hook hashes it
          role: 'cinema_manager',
          oauth_provider: 'local',
          is_active: true,
          is_verified: true
        }
      });

      if (cinmCreated) {
        console.log(`Cinema Manager "${cinemaManagerEmail}" created.`);
      } else {
        cinemaManager.password_hash = 'password123';
        cinemaManager.phone = `${p.phonePrefix}0000002`;
        cinemaManager.full_name = `Quản lý Rạp ${p.cinemaName}`;
        await cinemaManager.save();
        console.log(`Cinema Manager "${cinemaManagerEmail}" already existed, password reset.`);
      }

      // Link Cinema Manager to Cinema
      const [cinemaAssignment, cinmaCreated] = await db.CinemaManagerAssignment.findOrCreate({
        where: { user_id: cinemaManager.id },
        defaults: {
          user_id: cinemaManager.id,
          cinema_id: cinema.id,
          is_active: true
        }
      });

      if (!cinemaAssignment.is_active || cinemaAssignment.cinema_id !== cinema.id) {
        await cinemaAssignment.update({ cinema_id: cinema.id, is_active: true });
        console.log(`Cinema Manager Assignment updated for cinema ${cinema.id}.`);
      } else {
        console.log(`Cinema Manager Assignment linked.`);
      }

      // 5. Find or create Staff User
      const staffEmail = `staff.${p.code}@cinema.vn`;
      let [staffUser, staffCreated] = await db.User.findOrCreate({
        where: { email: staffEmail },
        defaults: {
          email: staffEmail,
          phone: `${p.phonePrefix}0000003`,
          full_name: `Nhân viên ${p.cinemaName}`,
          password_hash: 'password123', // hook hashes it
          role: 'cinema_staff',
          oauth_provider: 'local',
          is_active: true,
          is_verified: true
        }
      });

      if (staffCreated) {
        console.log(`Staff User "${staffEmail}" created.`);
      } else {
        staffUser.password_hash = 'password123';
        staffUser.phone = `${p.phonePrefix}0000003`;
        staffUser.full_name = `Nhân viên ${p.cinemaName}`;
        await staffUser.save();
        console.log(`Staff User "${staffEmail}" already existed, password reset.`);
      }

      // Link Staff to Cinema
      const [staffAssignment, staffAssignedCreated] = await db.StaffAssignment.findOrCreate({
        where: { user_id: staffUser.id },
        defaults: {
          user_id: staffUser.id,
          cinema_id: cinema.id,
          is_active: true
        }
      });

      if (!staffAssignedCreated) {
        await staffAssignment.update({ cinema_id: cinema.id, is_active: true });
        console.log(`Staff Assignment updated for cinema ${cinema.id}.`);
      } else {
        console.log(`Staff Assignment linked.`);
      }
    }

    console.log('\n--- All seeding updates finished successfully! ---');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding data:', err);
    process.exit(1);
  }
}

run();
