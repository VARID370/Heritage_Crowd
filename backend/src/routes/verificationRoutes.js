const express = require('express');
const router = express.Router();
const { verifyTicket, getVerificationLogs } = require('../controllers/verificationController');
const { authenticateToken, authorizeRoles } = require('../middleware/authMiddleware');

// Admin only verification routes
router.use(authenticateToken);
router.use(authorizeRoles('admin'));

router.post('/scan', verifyTicket);
router.get('/logs', getVerificationLogs);

module.exports = router;

