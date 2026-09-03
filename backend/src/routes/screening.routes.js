const router = require('express').Router();
const ctrl = require('../controllers/screening.controller');
const { authenticate } = require('../middlewares/authenticate');
const { authorize, resolveClusterFromRoom, authorizeCluster } = require('../middlewares/authorize');

// Public — GET /api/screenings/:id
router.get('/:id', ctrl.getScreeningDetail);
// Public — GET /api/screenings/:id/seats
router.get('/:id/seats', ctrl.getScreeningSeats);

// Admin — POST /api/admin/screenings
// Cluster Manager + Cinema Staff + Cinema Manager + Dev có thể tạo suất chiếu
router.post('/',
  authenticate,
  authorize('dev', 'cluster_manager', 'cinema_staff', 'cinema_manager'),
  ctrl.createScreening
);

// Admin — PUT /api/admin/screenings/:id
router.put('/:id',
  authenticate,
  authorize('dev', 'cluster_manager', 'cinema_staff', 'cinema_manager'),
  ctrl.updateScreening
);

// Admin — DELETE /api/admin/screenings/:id
router.delete('/:id',
  authenticate,
  authorize('dev', 'cluster_manager', 'cinema_staff', 'cinema_manager'),
  ctrl.deleteScreening
);

// Admin — POST /api/admin/screenings/:id/cancel-compensate
router.post('/:id/cancel-compensate',
  authenticate,
  authorize('dev', 'cluster_manager', 'cinema_manager'),
  ctrl.forceCancelAndCompensate
);

module.exports = router;