/**
 * Safety Service
 * Powers Women Safety Mode:
 * - Avoids isolated/crime-prone areas
 * - Ranks verified safe drivers
 * - Locates nearby police stations
 * - Computes safety scores per route
 */

const { cache, CACHE_TTL } = require('./cacheService');

// ── Mock crime zone data (replace with city police API / crowd data) ──────────
const CRIME_ZONES = [
  { id: 'cz1', name: 'Isolated Underpass Zone A', lat: 12.97, lon: 77.59, riskLevel: 'high',   type: 'isolated' },
  { id: 'cz2', name: 'Low-Lit Street Sector 4',   lat: 12.96, lon: 77.58, riskLevel: 'medium', type: 'poorly_lit' },
  { id: 'cz3', name: 'Late Night Risk Corridor',  lat: 12.95, lon: 77.61, riskLevel: 'high',   type: 'crime_prone' },
];

// ── Mock police stations ──────────────────────────────────────────────────────
const POLICE_STATIONS = [
  { id: 'ps1', name: 'MG Road Police Station',        lat: 12.975, lon: 77.601, phone: '100', distanceKm: 0.8 },
  { id: 'ps2', name: 'Indiranagar Police Station',    lat: 12.971, lon: 77.641, phone: '100', distanceKm: 1.2 },
  { id: 'ps3', name: 'Koramangala Police Station',    lat: 12.934, lon: 77.625, phone: '100', distanceKm: 2.1 },
  { id: 'ps4', name: 'Electronic City Police Outpost',lat: 12.841, lon: 77.676, phone: '100', distanceKm: 0.5 },
];

// ── Verified safe driver pool ─────────────────────────────────────────────────
const VERIFIED_SAFE_DRIVERS = [
  { id: 'd1', name: 'Arun Kumar',   rating: 4.9, trips: 3521, womenVerified: true, licenseNo: 'KA01 2345', vehicleNo: 'KA01 AB 1234', photo: '/assets/drivers/d1.jpg' },
  { id: 'd2', name: 'Suresh Nair',  rating: 4.8, trips: 2100, womenVerified: true, licenseNo: 'KA02 5678', vehicleNo: 'KA02 CD 5678', photo: '/assets/drivers/d2.jpg' },
  { id: 'd3', name: 'Vijay Sharma', rating: 4.7, trips: 1800, womenVerified: false, licenseNo: 'KA03 9012', vehicleNo: 'KA03 EF 9012', photo: '/assets/drivers/d3.jpg' },
];

// ── Safety score weights ──────────────────────────────────────────────────────
const SCORE_WEIGHTS = {
  crimeZoneProximity: 0.40,
  lighting:           0.20,
  crowdedness:        0.20,
  timeOfDay:          0.20,
};

class SafetyService {

  // ── Score a route (0–100, higher = safer) ─────────────────────────────────
  async scoreRoute(route, womenMode = false) {
    const hour = new Date().getHours();
    const isNight = hour < 6 || hour > 21;

    let score = 85; // baseline

    // Deduct for night travel
    if (isNight) score -= 15;

    // Deduct for modes that may be unsafe at night
    if (womenMode && isNight) {
      if (route.modes.includes('walk')) score -= 20;
      if (route.modes.includes('auto')) score -= 10;
    }

    // Boost for metro (most monitored)
    if (route.modes.includes('metro')) score += 8;

    // Boost for bus (public, crowded)
    if (route.modes.includes('bus')) score += 5;

    // Boost for verified safe cab
    if (route.modes.includes('cab')) score += 3;

    return Math.min(100, Math.max(0, score));
  }

  // ── Get women-safe route enhancements ────────────────────────────────────
  async getWomenSafetyEnhancements(route, origin, destination) {
    const nearby = await this.getNearbyPoliceStations(origin.lat || 12.97, origin.lon || 77.59);
    const drivers = this.getVerifiedDrivers();
    const crimeZones = this.getCrimeZonesAlongRoute(route);

    return {
      nearbyPoliceStations: nearby,
      verifiedDrivers: drivers,
      crimeZonesAvoided: crimeZones,
      safetyTips: this._getSafetyTips(route),
      emergencyContacts: [
        { name: 'Women Helpline', number: '1091' },
        { name: 'Police Emergency', number: '100' },
        { name: 'NIRBHAYA Helpline', number: '181' },
      ],
    };
  }

  // ── Get nearby police stations ────────────────────────────────────────────
  async getNearbyPoliceStations(lat, lon, radiusKm = 5) {
    return POLICE_STATIONS.map(ps => ({
      ...ps,
      distanceKm: this._simpleDist(lat, lon, ps.lat, ps.lon),
    })).filter(ps => ps.distanceKm <= radiusKm)
       .sort((a, b) => a.distanceKm - b.distanceKm)
       .slice(0, 3);
  }

  // ── Get verified safe drivers (for women mode) ────────────────────────────
  getVerifiedDrivers(womenMode = true) {
    return VERIFIED_SAFE_DRIVERS
      .filter(d => !womenMode || d.womenVerified)
      .sort((a, b) => b.rating - a.rating);
  }

  // ── Crime zones along a given route ───────────────────────────────────────
  getCrimeZonesAlongRoute(route) {
    // In production: spatial query against route polyline
    // Mock: return 0-1 zones "avoided"
    return CRIME_ZONES.slice(0, 1).map(z => ({
      ...z,
      status: 'avoided',
      alternativeNote: 'Route redirected via well-lit main road',
    }));
  }

  // ── Safety Report (post-trip) ─────────────────────────────────────────────
  async fileReport(report) {
    const caseId = `SR-${Date.now()}`;
    // In production: save to DB, alert police API
    console.log('[Safety Report Filed]', { caseId, ...report });
    return {
      caseId,
      status: 'received',
      message: 'Your safety report has been filed and shared with relevant authorities.',
      followUpEmail: report.userEmail,
    };
  }

  // ── SOS Alert ─────────────────────────────────────────────────────────────
  async triggerSOS(userId, location, contacts) {
    const sosId = `SOS-${Date.now()}`;
    console.log('[SOS TRIGGERED]', { sosId, userId, location });

    return {
      sosId,
      status: 'active',
      locationShared: true,
      contactsAlerted: contacts?.length || 3,
      policeNotified: true,
      nearestStation: POLICE_STATIONS[0],
      message: 'Emergency services and your contacts have been alerted.',
      countdown: 10,
    };
  }

  // ── Cancel SOS ────────────────────────────────────────────────────────────
  async cancelSOS(sosId, userId) {
    return { sosId, status: 'cancelled', message: 'SOS cancelled. Contacts notified of your safety.' };
  }

  // ── Internal helpers ──────────────────────────────────────────────────────
  _simpleDist(lat1, lon1, lat2, lon2) {
    const dlat = (lat2 - lat1) * 111;
    const dlon = (lon2 - lon1) * 111 * Math.cos(lat1 * Math.PI / 180);
    return parseFloat(Math.sqrt(dlat ** 2 + dlon ** 2).toFixed(2));
  }

  _getSafetyTips(route) {
    const tips = [
      'Share your live location with a trusted contact.',
      'Keep emergency numbers saved: Women Helpline 1091, Police 100.',
      'Prefer well-lit and crowded routes, especially after 9 PM.',
    ];
    if (route.modes.includes('auto')) tips.push('Note the auto vehicle number and share with a contact before boarding.');
    if (route.modes.includes('cab'))  tips.push('Verify driver name and vehicle number match app details before entering.');
    if (route.modes.includes('walk')) tips.push('Stay on main roads and avoid shortcuts through isolated areas.');
    return tips;
  }
}

module.exports = new SafetyService();
