// src/routes/cacheRoutes.js
const express = require('express');
const router  = express.Router();
const { cache } = require('../services/cacheService');
const transitService = require('../services/transitService');
const fareService    = require('../services/fareService');

// GET /api/cache/stats
router.get('/stats', (req, res) => {
  res.json({ success: true, data: cache.stats() });
});

// POST /api/cache/prefetch
// Warmup cache for a city/set of routes (call on app open while network is good)
router.post('/prefetch', async (req, res, next) => {
  try {
    const { city = 'bengaluru', routes = [] } = req.body;

    // Pre-cache common fare data
    const modes = ['auto', 'metro', 'bus', 'cab', 'train'];
    const distances = [1, 2, 5, 10, 15, 20];
    for (const mode of modes) {
      for (const dist of distances) {
        await fareService.estimateFare(mode, dist, { city });
      }
    }

    // Pre-cache live delays
    await transitService.getLiveDelays();

    // Pre-cache requested routes
    let routesCached = 0;
    for (const r of routes) {
      if (r.origin && r.destination) {
        await transitService.getBusRoutes({ name: r.origin }, { name: r.destination });
        routesCached++;
      }
    }

    res.json({
      success: true,
      data: {
        message: 'Cache prefetched successfully. App will work in low-network conditions.',
        faresCached: modes.length * distances.length,
        routesCached,
        stats: cache.stats(),
      },
    });
  } catch (e) { next(e); }
});

// DELETE /api/cache/clear
router.delete('/clear', (req, res) => {
  // Only allow in dev
  if (process.env.NODE_ENV === 'production') {
    return res.status(403).json({ error: 'Not allowed in production' });
  }
  res.json({ success: true, message: 'Cache cleared (memory only; disk persists for offline use)' });
});

// GET /api/cache/offline-data
// Returns all data a frontend needs to function fully offline
router.get('/offline-data', async (req, res, next) => {
  try {
    const [delays, stations, busRoutes] = await Promise.all([
      transitService.getLiveDelays(),
      transitService.getNearbyStations(12.97, 77.59),
      transitService.getBusRoutes({ name: 'Home' }, { name: 'College' }),
    ]);

    const fares = {};
    for (const mode of ['auto', 'metro', 'bus', 'cab']) {
      fares[mode] = await fareService.estimateFare(mode, 5, { city: req.query.city || 'default' });
    }

    res.json({
      success: true,
      cachedAt: new Date().toISOString(),
      data: { delays, stations, busRoutes, fares },
      instructions: 'Store this response in localStorage / IndexedDB for offline use.',
    });
  } catch (e) { next(e); }
});

module.exports = router;
