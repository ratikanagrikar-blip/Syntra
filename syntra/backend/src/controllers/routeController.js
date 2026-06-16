/**
 * Route Controller
 * POST /api/routes/find  - Find best routes
 * GET  /api/routes/:id   - Get a specific route
 * POST /api/routes/compare - Compare multiple routes
 */

const routeService  = require('../services/routeService');
const etaService    = require('../services/etaService');
const safetyService = require('../services/safetyService');

const findRouteValidation = [];

// ── POST /api/routes/find ─────────────────────────────────────────────────────
exports.findRoutes = async (req, res, next) => {
  try {
    const { origin, destination, womenMode = false, preferences = {}, departureTime } = req.body;

    // Normalise origin/destination (accept string or {name,lat,lon} object)
    const from = typeof origin === 'string' ? { name: origin, lat: 12.971, lon: 77.595 } : origin;
    const to   = typeof destination === 'string' ? { name: destination, lat: 12.934, lon: 77.626 } : destination;

    // Find routes
    const result = await routeService.findRoutes({ origin: from, destination: to, womenMode, preferences });

    // Enrich first 3 routes with ETA
    const routesWithETA = await Promise.all(
      result.routes.slice(0, 5).map(async route => {
        const eta = await etaService.predictJourneyETA(route, departureTime);
        return { ...route, eta };
      })
    );

    // If women mode, attach safety enhancements for recommended route
    let safetyEnhancements = null;
    if (womenMode && routesWithETA.length) {
      safetyEnhancements = await safetyService.getWomenSafetyEnhancements(routesWithETA[0], from, to);
    }

    res.json({
      success: true,
      language: req.language,
      translations: req.translations,
      data: {
        ...result,
        routes: routesWithETA,
        safetyEnhancements,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── GET /api/routes/labels ────────────────────────────────────────────────────
exports.getLabels = (req, res) => {
  res.json({
    labels: ['recommended', 'fastest', 'cheapest', 'greenest', 'safest', 'comfort'],
    translations: req.translations,
  });
};

// ── POST /api/routes/compare ──────────────────────────────────────────────────
exports.compareRoutes = async (req, res, next) => {
  try {
    const { routeIds, origin, destination } = req.body;
    const from = typeof origin === 'string' ? { name: origin } : origin;
    const to   = typeof destination === 'string' ? { name: destination } : destination;

    const all = await routeService.findRoutes({ origin: from, destination: to });
    const selected = all.routes.filter((_, i) => !routeIds || routeIds.includes(i));

    // Build comparison matrix
    const matrix = {
      routes: selected,
      comparison: {
        time:    selected.map(r => ({ id: r.id, value: r.estimatedMinutes, unit: 'min' })),
        cost:    selected.map(r => ({ id: r.id, value: r.estimatedFare?.min, unit: '₹' })),
        carbon:  selected.map(r => ({ id: r.id, value: r.carbonKg, unit: 'kg CO₂' })),
        safety:  selected.map(r => ({ id: r.id, value: r.safetyScore, unit: '/100' })),
        comfort: selected.map(r => ({ id: r.id, value: r.comfortScore, unit: '/10' })),
      },
    };

    res.json({ success: true, data: matrix });
  } catch (err) {
    next(err);
  }
};

exports.findRouteValidation = findRouteValidation;
