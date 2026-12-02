const express = require('express');
const router = express.Router();
const { discover, getSiteDetails, getSiteSlots, getSiteGuides } = require('../controllers/siteController');

// Dynamic discovery via OpenStreetMap
router.get('/discover', discover);

// Site slots & certified guides
router.get('/:siteId/slots', getSiteSlots);
router.get('/:siteId/guides', getSiteGuides);

// Specific site details (by OSM ID or Bookable Site ID)
router.get('/:id', getSiteDetails);

module.exports = router;

