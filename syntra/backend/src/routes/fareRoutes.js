// src/routes/fareRoutes.js
const express = require('express');
const router  = express.Router();
const fareService = require('../services/fareService');

// GET /api/fares/estimate?mode=auto&distance=5.2&city=bengaluru
router.get('/estimate', async (req, res, next) => {
  try {
    const { mode, distance, city, isNight, cabType, travelClass } = req.query;
    const fare = await fareService.estimateFare(mode || 'auto', parseFloat(distance) || 5, {
      city, isNight: isNight === 'true', cabType, travelClass
    });
    res.json({ success: true, data: fare, translation: req.t('govtFare') });
  } catch (e) { next(e); }
});

// POST /api/fares/journey
router.post('/journey', async (req, res, next) => {
  try {
    const { legs, city, isNight } = req.body;
    if (!legs || !Array.isArray(legs)) return res.status(400).json({ error: 'legs[] required' });
    const data = await fareService.journeyFareBreakdown(legs, { city, isNight });
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// POST /api/fares/report-overcharge
router.post('/report-overcharge', (req, res) => {
  const result = fareService.logOverchargeReport(req.body);
  res.json({ success: true, data: result });
});

module.exports = router;
