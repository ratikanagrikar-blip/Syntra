/**
 * Route Planning Service
 * Computes multi-modal routes (walk + metro + bus + cab + auto + train)
 * and ranks them by time, cost, carbon footprint, safety, and comfort.
 */

const { cache, CACHE_TTL } = require('./cacheService');
const fareService = require('./fareService');
const safetyService = require('./safetyService');
const transitService = require('./transitService');

// ── Carbon emission factors (kg CO₂ per km) ──────────────────────────────────
const CARBON = {
  walk: 0,
  cycle: 0,
  metro: 0.04,
  bus: 0.09,
  auto: 0.14,
  cab: 0.21,
  train: 0.04,
};

// ── Speed assumptions (km/h) for ETA estimation ───────────────────────────────
const SPEED = {
  walk: 5,
  cycle: 15,
  metro: 35,
  bus: 18,
  auto: 22,
  cab: 28,
  train: 60,
};

// ── Comfort scores (1-10) ─────────────────────────────────────────────────────
const COMFORT = {
  walk: 5, cycle: 6, metro: 7, bus: 5, auto: 6, cab: 9, train: 8,
};

class RouteService {

  /**
   * Main entry: find all viable route combinations between two points.
   * @param {Object} params - { origin, destination, womenMode, preferences, language }
   */
  async findRoutes(params) {
    const { origin, destination, womenMode = false, preferences = {} } = params;

    const cacheKey = cache.routeKey(origin.name || origin.lat, destination.name || destination.lat, 'all', womenMode);
    const cached = cache.get(cacheKey);
    if (cached) return { ...cached.value, _cached: true };

    // Compute straight-line distance as baseline (Haversine)
    const distanceKm = this._haversine(origin, destination);

    // Generate candidate routes
    const candidates = await this._generateCandidates(origin, destination, distanceKm, womenMode);

    // Enrich with fares, safety scores, ETAs
    const enriched = await Promise.all(
      candidates.map(r => this._enrichRoute(r, womenMode))
    );

    // Sort and label
    const result = {
      origin,
      destination,
      distanceKm: parseFloat(distanceKm.toFixed(2)),
      routes: this._sortAndLabel(enriched, preferences),
      generatedAt: new Date().toISOString(),
      womenMode,
    };

    cache.set(cacheKey, result, CACHE_TTL.ROUTE);
    return result;
  }

  // ── Generate multi-modal candidate routes ──────────────────────────────────
  async _generateCandidates(origin, destination, distanceKm, womenMode) {
    const candidates = [];

    // ① Direct Walk (short distances only)
    if (distanceKm <= 3) {
      candidates.push(this._buildRoute('walk_direct', [
        { mode: 'walk', from: origin.name, to: destination.name, distanceKm, notes: 'Walk the entire way' }
      ]));
    }

    // ② Metro + Walk (most cities)
    if (distanceKm >= 2) {
      candidates.push(this._buildRoute('metro_walk', [
        { mode: 'walk',  from: origin.name,          to: 'Nearest Metro Station', distanceKm: Math.min(1.2, distanceKm * 0.15), notes: 'Walk to metro station' },
        { mode: 'metro', from: 'Nearest Metro Station', to: 'Metro Station (Destination)',  distanceKm: distanceKm * 0.70, notes: 'Board metro line', busNo: null },
        { mode: 'walk',  from: 'Metro Station (Destination)', to: destination.name, distanceKm: Math.min(0.8, distanceKm * 0.10), notes: 'Walk to destination' },
      ]));
    }

    // ③ Bus (direct or 1 transfer)
    const busRoutes = await transitService.getBusRoutes(origin, destination);
    busRoutes.forEach(bus => {
      candidates.push(this._buildRoute(`bus_${bus.busNo}`, [
        { mode: 'walk', from: origin.name, to: `Bus Stop ${bus.boardingStop}`, distanceKm: bus.walkToBoardKm, notes: `Walk to bus stop` },
        { mode: 'bus',  from: `Bus Stop ${bus.boardingStop}`, to: `Bus Stop ${bus.alightStop}`, distanceKm: bus.routeDistanceKm, notes: `Board Bus ${bus.busNo}`, busNo: bus.busNo, stopName: bus.boardingStop, frequency: bus.frequencyMins },
        { mode: 'walk', from: `Bus Stop ${bus.alightStop}`, to: destination.name, distanceKm: bus.walkToDestKm, notes: 'Walk to destination' },
      ]));
    });

    // ④ Metro + Auto/E-Rickshaw (last mile)
    if (distanceKm >= 3) {
      candidates.push(this._buildRoute('metro_auto', [
        { mode: 'walk',  from: origin.name, to: 'Nearest Metro Station', distanceKm: Math.min(1.0, distanceKm * 0.12) },
        { mode: 'metro', from: 'Nearest Metro Station', to: 'Metro Station (Destination)', distanceKm: distanceKm * 0.65 },
        { mode: 'auto',  from: 'Metro Station (Destination)', to: destination.name, distanceKm: Math.min(3.5, distanceKm * 0.20), notes: 'Auto-rickshaw for last mile' },
      ]));
    }

    // ⑤ Cab (point-to-point, comfort)
    candidates.push(this._buildRoute('cab_direct', [
      { mode: 'cab', from: origin.name, to: destination.name, distanceKm, notes: 'Direct cab ride' },
    ]));

    // ⑥ Train (intercity or suburban rail)
    if (distanceKm >= 8) {
      candidates.push(this._buildRoute('train_route', [
        { mode: 'walk',  from: origin.name, to: 'Railway Station', distanceKm: Math.min(2.0, distanceKm * 0.10) },
        { mode: 'train', from: 'Railway Station', to: 'Destination Railway Station', distanceKm: distanceKm * 0.78 },
        { mode: 'auto',  from: 'Destination Railway Station', to: destination.name, distanceKm: Math.min(3.0, distanceKm * 0.12) },
      ]));
    }

    // ⑦ Bus + Metro combo
    if (distanceKm >= 5 && busRoutes.length > 0) {
      const bus = busRoutes[0];
      candidates.push(this._buildRoute('bus_metro', [
        { mode: 'walk',  from: origin.name, to: `Bus Stop ${bus.boardingStop}`, distanceKm: bus.walkToBoardKm },
        { mode: 'bus',   from: `Bus Stop ${bus.boardingStop}`, to: 'Interchange Station', distanceKm: bus.routeDistanceKm * 0.4, busNo: bus.busNo },
        { mode: 'metro', from: 'Interchange Station', to: 'Metro Station (Destination)', distanceKm: distanceKm * 0.4 },
        { mode: 'walk',  from: 'Metro Station (Destination)', to: destination.name, distanceKm: 0.5 },
      ]));
    }

    return candidates;
  }

  // ── Build raw route object ─────────────────────────────────────────────────
  _buildRoute(id, legs) {
    const totalDist = legs.reduce((s, l) => s + (l.distanceKm || 0), 0);
    const totalTime = legs.reduce((s, l) => s + (l.distanceKm || 0) / SPEED[l.mode] * 60, 0);
    const totalCarbon = legs.reduce((s, l) => s + (l.distanceKm || 0) * CARBON[l.mode], 0);

    return {
      id,
      legs,
      totalDistanceKm: parseFloat(totalDist.toFixed(2)),
      estimatedMinutes: Math.round(totalTime),
      carbonKg: parseFloat(totalCarbon.toFixed(3)),
      modes: [...new Set(legs.map(l => l.mode))],
    };
  }

  // ── Enrich route with fares, safety, live ETA ─────────────────────────────
  async _enrichRoute(route, womenMode) {
    // Fare breakdown per leg
    const fareBreakdown = await Promise.all(
      route.legs.map(async leg => {
        const fare = await fareService.estimateFare(leg.mode, leg.distanceKm);
        return { mode: leg.mode, ...fare };
      })
    );
    const totalFare = fareBreakdown.reduce((s, f) => s + (f.min || 0), 0);
    const totalFareMax = fareBreakdown.reduce((s, f) => s + (f.max || f.min || 0), 0);

    // Safety score
    const safetyScore = await safetyService.scoreRoute(route, womenMode);

    // Comfort score
    const comfortScore = Math.round(
      route.legs.reduce((s, l) => s + COMFORT[l.mode] * (l.distanceKm || 1), 0) /
      route.totalDistanceKm
    );

    // ETA (arrival time)
    const now = new Date();
    now.setMinutes(now.getMinutes() + route.estimatedMinutes);
    const eta = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

    return {
      ...route,
      fareBreakdown,
      estimatedFare: { min: Math.round(totalFare), max: Math.round(totalFareMax) },
      safetyScore,
      comfortScore,
      eta,
    };
  }

  // ── Sort routes and attach labels ──────────────────────────────────────────
  _sortAndLabel(routes, preferences) {
    const { prioritize = 'recommended' } = preferences;

    // Score each route
    const scored = routes.map(r => {
      const timeScore    = 100 - Math.min(100, r.estimatedMinutes);
      const costScore    = 100 - Math.min(100, r.estimatedFare.min / 2);
      const carbonScore  = 100 - Math.min(100, r.carbonKg * 80);
      const safetyScore  = r.safetyScore;
      const comfortScore = r.comfortScore * 10;

      const composite = (timeScore * 0.25) + (costScore * 0.25) + (carbonScore * 0.15) + (safetyScore * 0.20) + (comfortScore * 0.15);
      return { ...r, _scores: { timeScore, costScore, carbonScore, safetyScore, comfortScore, composite } };
    });

    // Sort by chosen priority
    const sortFns = {
      recommended: (a, b) => b._scores.composite - a._scores.composite,
      fastest:     (a, b) => a.estimatedMinutes - b.estimatedMinutes,
      cheapest:    (a, b) => a.estimatedFare.min - b.estimatedFare.min,
      greenest:    (a, b) => a.carbonKg - b.carbonKg,
      safest:      (a, b) => b.safetyScore - a.safetyScore,
      comfort:     (a, b) => b.comfortScore - a.comfortScore,
    };
    scored.sort(sortFns[prioritize] || sortFns.recommended);

    // Attach labels
    const labelMap = {
      recommended: '⭐ Recommended',
      fastest:     '⚡ Fastest',
      cheapest:    '💰 Cheapest',
      greenest:    '🌿 Greenest',
      safest:      '🔒 Safest',
      comfort:     '🛋️ Most Comfortable',
    };

    const usedLabels = new Set();
    return scored.map((r, idx) => {
      let label = idx === 0 ? (labelMap[prioritize] || '⭐ Recommended') : null;

      // Also tag special routes
      if (!usedLabels.has('fastest')  && r.estimatedMinutes === Math.min(...scored.map(x => x.estimatedMinutes))) { label = label || '⚡ Fastest'; usedLabels.add('fastest'); }
      if (!usedLabels.has('cheapest') && r.estimatedFare.min === Math.min(...scored.map(x => x.estimatedFare.min))) { label = label || '💰 Cheapest'; usedLabels.add('cheapest'); }
      if (!usedLabels.has('greenest') && r.carbonKg === Math.min(...scored.map(x => x.carbonKg))) { label = label || '🌿 Greenest'; usedLabels.add('greenest'); }

      return { ...r, label };
    });
  }

  // ── Haversine distance (km) ────────────────────────────────────────────────
  _haversine(a, b) {
    const toRad = d => d * Math.PI / 180;
    const R = 6371;
    const dLat = toRad((b.lat || 0) - (a.lat || 0));
    const dLon = toRad((b.lon || b.lng || 0) - (a.lon || a.lng || 0));
    const lat1 = toRad(a.lat || 0);
    const lat2 = toRad(b.lat || 0);
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x)) || 8; // default 8 km if no coords
  }
}

module.exports = new RouteService();
