// src/routes/etaRoutes.js
const express = require('express');
const router  = express.Router();
const etaService = require('../services/etaService');

// POST /api/eta/predict
router.post('/predict', async (req, res, next) => {
  try {
    const { route, departureTime } = req.body;
    if (!route) return res.status(400).json({ error: 'route is required' });
    const data = await etaService.predictJourneyETA(route, departureTime);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// GET /api/eta/stop?stop=MG Road&busNo=127
router.get('/stop', async (req, res, next) => {
  try {
    const { stop, busNo } = req.query;
    const data = await etaService.getStopETA(stop, busNo);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// POST /api/eta/monitor
router.post('/monitor', async (req, res, next) => {
  try {
    const { journeyId, currentLegIndex, route } = req.body;
    const data = await etaService.monitorDelay(journeyId, currentLegIndex || 0, route);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

// POST /api/eta/subscribe
router.post('/subscribe', async (req, res, next) => {
  try {
    const { userId, stopName, busNo, notifyMinsBefore } = req.body;
    const data = await etaService.subscribeArrivalAlert(userId, stopName, busNo, notifyMinsBefore);
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

module.exports = router;
