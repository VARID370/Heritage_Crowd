const express = require('express');
const router = express.Router();
const {
  getDashboardStats,
  configureSite,
  getAllSites,
  updateSite,
  createSlot,
  getAllBookings,
  getGuides,
  createGuide,
  updateGuide,
  assignGuideToBooking,
} = require('../controllers/adminController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

// Require authentication and Admin role
router.use(authenticateToken);
router.use(authorizeRoles('admin'));

router.get('/dashboard-stats', getDashboardStats);
router.get('/sites', getAllSites);
router.post('/sites/configure', configureSite);
router.patch('/sites/:id', updateSite);
router.post('/slots', createSlot);
router.get('/bookings', getAllBookings);
router.patch('/bookings/:id/assign-guide', assignGuideToBooking);
router.get('/guides', getGuides);
router.post('/guides', createGuide);
router.patch('/guides/:id', updateGuide);

module.exports = router;

