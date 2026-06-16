/**
 * Fare Service
 * Calculates government-approved fares for each transport mode.
 * Auto-rickshaw rates use official city-wise tariff tables to
 * protect users from surge / overcharging.
 */

const { cache, CACHE_TTL } = require('./cacheService');

// ── Official Fare Tables (India) ──────────────────────────────────────────────
// Source: State Transport Authority rate cards (update annually)
const FARE_TABLES = {
  auto: {
    // City-specific government rates
    default: { baseFare: 25, perKm: 15, minimumKm: 1.5 },
    mumbai:  { baseFare: 23, perKm: 14.04, minimumKm: 1.5 },
    delhi:   { baseFare: 25, perKm: 9.50, minimumKm: 1.5, nightSurcharge: 0.25 },
    bengaluru: { baseFare: 30, perKm: 15, minimumKm: 1.5 },
    hyderabad: { baseFare: 20, perKm: 12, minimumKm: 1.5 },
    chennai:   { baseFare: 25, perKm: 13, minimumKm: 1.5 },
    pune:      { baseFare: 22, perKm: 14, minimumKm: 1.5 },
    nagpur:    { baseFare: 18, perKm: 12, minimumKm: 1.5 },
    kolkata:   { baseFare: 25, perKm: 10, minimumKm: 2.0 },
    ahmedabad: { baseFare: 22, perKm: 13, minimumKm: 1.5 },
  },
  metro: {
    default: { baseFare: 10, perKm: 2.5, max: 60 },
    mumbai:  { baseFare: 10, perKm: 2.5, max: 50 },
    delhi:   { baseFare: 10, perKm: 2,   max: 60 },
    bengaluru: { baseFare: 10, perKm: 2.5, max: 55 },
    hyderabad: { baseFare: 10, perKm: 2.5, max: 60 },
    chennai:   { baseFare: 10, perKm: 2.5, max: 55 },
  },
  bus: {
    default: { baseFare: 5, perKm: 1.0, max: 40 },
  },
  train: {
    default: { baseFare: 10, perKm: 0.6 },
    sleeper: { baseFare: 25, perKm: 0.8 },
    ac:      { baseFare: 50, perKm: 1.5 },
  },
  cab: {
    default:  { baseFare: 40, perKm: 14, surge: 1.0 },
    ac:       { baseFare: 50, perKm: 16, surge: 1.0 },
    premium:  { baseFare: 80, perKm: 22, surge: 1.0 },
  },
  walk:  { min: 0, max: 0 },
  cycle: { min: 0, max: 0 },
};

// Surge detection window: fare is considered surged if > 20% above govt rate
const SURGE_THRESHOLD = 1.20;

class FareService {

  /**
   * Estimate fare for a single leg
   * @param {string} mode  - transport mode
   * @param {number} distKm - leg distance in km
   * @param {Object} opts  - { city, travelClass, isNight }
   */
  async estimateFare(mode, distKm = 0, opts = {}) {
    const cacheKey = cache.fareKey(mode, distKm);
    const cached = cache.get(cacheKey);
    if (cached) return cached.value;

    let result;
    switch (mode) {
      case 'auto':       result = this._autoFare(distKm, opts); break;
      case 'metro':      result = this._metroFare(distKm, opts); break;
      case 'bus':        result = this._busFare(distKm, opts); break;
      case 'train':      result = this._trainFare(distKm, opts); break;
      case 'cab':        result = this._cabFare(distKm, opts); break;
      case 'walk':
      case 'cycle':
        result = { min: 0, max: 0, currency: '₹', breakdown: [], govtApproved: true };
        break;
      default:
        result = { min: 0, max: 0, currency: '₹', breakdown: [] };
    }

    cache.set(cacheKey, result, CACHE_TTL.FARE);
    return result;
  }

  // ── Auto-Rickshaw (most important for anti-surge) ─────────────────────────
  _autoFare(distKm, opts = {}) {
    const city = (opts.city || 'default').toLowerCase();
    const rates = FARE_TABLES.auto[city] || FARE_TABLES.auto.default;
    const effectiveDist = Math.max(distKm, rates.minimumKm);
    const base = rates.baseFare;
    const distance = Math.max(0, effectiveDist - rates.minimumKm) * rates.perKm;
    const nightAdd  = opts.isNight ? (base + distance) * (rates.nightSurcharge || 0) : 0;
    const govtFare  = Math.round(base + distance + nightAdd);

    return {
      min: govtFare,
      max: Math.round(govtFare * 1.10), // ±10% tolerance
      currency: '₹',
      govtApproved: true,
      govtRate: govtFare,
      breakdown: [
        { label: 'Base Fare',     amount: base },
        { label: `Distance (${effectiveDist.toFixed(1)} km × ₹${rates.perKm})`, amount: Math.round(distance) },
        ...(nightAdd ? [{ label: 'Night Surcharge', amount: Math.round(nightAdd) }] : []),
        { label: 'Govt. Approved Total', amount: govtFare, highlight: true },
      ],
      antiSurgeNote: `If driver asks more than ₹${Math.round(govtFare * SURGE_THRESHOLD)}, report via app.`,
      reportUrl: '/api/fares/report-overcharge',
    };
  }

  // ── Metro ─────────────────────────────────────────────────────────────────
  _metroFare(distKm, opts = {}) {
    const city = (opts.city || 'default').toLowerCase();
    const rates = FARE_TABLES.metro[city] || FARE_TABLES.metro.default;
    const fare = Math.min(rates.baseFare + distKm * rates.perKm, rates.max);
    return {
      min: Math.round(fare),
      max: Math.round(fare),
      currency: '₹',
      govtApproved: true,
      breakdown: [
        { label: 'Metro Fare', amount: Math.round(fare) },
      ],
    };
  }

  // ── Bus ───────────────────────────────────────────────────────────────────
  _busFare(distKm, opts = {}) {
    const rates = FARE_TABLES.bus.default;
    const fare = Math.min(rates.baseFare + distKm * rates.perKm, rates.max);
    return {
      min: Math.round(fare),
      max: Math.round(fare),
      currency: '₹',
      govtApproved: true,
      breakdown: [{ label: 'Bus Fare', amount: Math.round(fare) }],
    };
  }

  // ── Train ─────────────────────────────────────────────────────────────────
  _trainFare(distKm, opts = {}) {
    const cls = opts.travelClass || 'default';
    const rates = FARE_TABLES.train[cls] || FARE_TABLES.train.default;
    const fare = rates.baseFare + distKm * rates.perKm;
    return {
      min: Math.round(fare),
      max: Math.round(fare * 1.5), // range for different classes
      currency: '₹',
      govtApproved: true,
      breakdown: [
        { label: 'Base Fare',       amount: rates.baseFare },
        { label: 'Distance Charge', amount: Math.round(distKm * rates.perKm) },
      ],
    };
  }

  // ── Cab ───────────────────────────────────────────────────────────────────
  _cabFare(distKm, opts = {}) {
    const tier = opts.cabType || 'default';
    const rates = FARE_TABLES.cab[tier] || FARE_TABLES.cab.default;
    const base = rates.baseFare * (rates.surge || 1);
    const dist = distKm * rates.perKm * (rates.surge || 1);
    const fare = base + dist;
    return {
      min: Math.round(fare),
      max: Math.round(fare * 1.2),
      currency: '₹',
      govtApproved: false,
      surgePossible: true,
      breakdown: [
        { label: 'Base Fare',       amount: Math.round(base) },
        { label: 'Distance Charge', amount: Math.round(dist) },
      ],
    };
  }

  // ── Full Journey Breakdown ────────────────────────────────────────────────
  async journeyFareBreakdown(legs, opts = {}) {
    const breakdown = await Promise.all(
      legs.map(async leg => ({
        mode: leg.mode,
        from: leg.from,
        to:   leg.to,
        distanceKm: leg.distanceKm,
        fare: await this.estimateFare(leg.mode, leg.distanceKm, opts),
      }))
    );

    const total = breakdown.reduce((s, b) => ({
      min: s.min + b.fare.min,
      max: s.max + (b.fare.max || b.fare.min),
    }), { min: 0, max: 0 });

    return { legs: breakdown, total: { min: Math.round(total.min), max: Math.round(total.max) }, currency: '₹' };
  }

  // ── Report Overcharge ─────────────────────────────────────────────────────
  logOverchargeReport(data) {
    // In production: save to DB, alert authorities
    console.log('[Overcharge Report]', data);
    return { reported: true, caseId: `OC-${Date.now()}`, message: 'Report received. Action will be taken.' };
  }
}

module.exports = new FareService();
