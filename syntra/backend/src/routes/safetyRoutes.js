// src/routes/safetyRoutes.js
const express = require('express');
const router  = express.Router();
const safetyService = require('../services/safetyService');

// GET /api/safety/police-stations?lat=12.97&lon=77.59
router.get('/police-stations', async (req, res, next) => {
  try {
    const { lat, lon, radius } = req.query;
    const data = await safetyService.getNearbyPoliceStations(
      parseFloat(lat) || 12.97,
      parseFloat(lon) || 77.59,
      parseFloat(radius) || 5
    );
    res.json({ success: true, data, emergency: { womenHelpline: '1091', police: '100', nirbhaya: '181' } });
  } catch (e) { next(e); }
});

// GET /api/safety/verified-drivers?womenMode=true
router.get('/verified-drivers', (req, res) => {
  const { womenMode } = req.query;
  const data = safetyService.getVerifiedDrivers(womenMode !== 'false');
  res.json({ success: true, data });
});

// POST /api/safety/sos
router.post('/sos', async (req, res, next) => {
  try {
    const { userId, location, emergencyContacts } = req.body;
    const data = await safetyService.triggerSOS(userId, location, emergencyContacts);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// POST /api/safety/sos/cancel
router.post('/sos/cancel', async (req, res, next) => {
  try {
    const { sosId, userId } = req.body;
    const data = await safetyService.cancelSOS(sosId, userId);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// POST /api/safety/report
router.post('/report', async (req, res, next) => {
  try {
    const data = await safetyService.fileReport(req.body);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// GET /api/safety/tips?mode=auto
router.get('/tips', (req, res) => {
  const tips = {
    general: ['Share your live location with a trusted contact.', 'Save emergency numbers: 100 (Police), 1091 (Women Helpline).'],
    auto:    ['Note the auto vehicle number and share before boarding.', 'Prefer day travel; avoid isolated stops.'],
    cab:     ['Verify driver name and vehicle match app details.', 'Sit in the back seat.'],
    walk:    ['Stay on main roads. Avoid shortcuts at night.', 'Walk with confidence and stay aware of your surroundings.'],
    metro:   ['Board women-only coach if available.', 'Report any suspicious activity to metro staff.'],
    bus:     ['Board from official stops.', 'Women-reserved seats are at the front.'],
  };
  const mode = req.query.mode || 'general';
  res.json({ success: true, tips: tips[mode] || tips.general });
});

module.exports = router;
