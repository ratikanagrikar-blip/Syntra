// src/routes/transitRoutes.js
const express = require('express');
const router  = express.Router();
const transitService = require('../services/transitService');

// GET /api/transit/bus-eta?stop=MG Road&busNo=127
router.get('/bus-eta', async (req, res, next) => {
  try {
    const { stop, busNo } = req.query;
    const data = await transitService.getBusETA(stop || 'Central', busNo || '127');
    res.json({ success: true, data, language: req.language });
  } catch (e) { next(e); }
});

// GET /api/transit/metro-schedule?station=MG Road
router.get('/metro-schedule', async (req, res, next) => {
  try {
    const data = await transitService.getMetroSchedule(req.query.station || 'MG Road');
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// GET /api/transit/live-delays
router.get('/live-delays', async (req, res, next) => {
  try {
    const data = await transitService.getLiveDelays();
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// GET /api/transit/nearby-stations?lat=12.97&lon=77.59
router.get('/nearby-stations', async (req, res, next) => {
  try {
    const { lat, lon, radius } = req.query;
    const data = await transitService.getNearbyStations(
      parseFloat(lat) || 12.97,
      parseFloat(lon) || 77.59,
      parseFloat(radius) || 2
    );
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// GET /api/transit/bus-routes?origin=Home&destination=College
router.get('/bus-routes', async (req, res, next) => {
  try {
    const { origin, destination } = req.query;
    const data = await transitService.getBusRoutes(
      { name: origin || 'Origin' },
      { name: destination || 'Destination' }
    );
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

module.exports = router;
