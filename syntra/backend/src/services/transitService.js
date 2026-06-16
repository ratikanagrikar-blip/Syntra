/**
 * Transit Service
 * Provides bus route numbers, metro schedules, and train timetables.
 * In production: connect to GTFS feeds / city transit APIs.
 * Currently uses mock + cached data with realistic structures.
 */

const { cache, CACHE_TTL } = require('./cacheService');

// ── Mock bus network (replace with GTFS feed or city API) ────────────────────
const MOCK_BUS_NETWORK = [
  { busNo: '127', name: 'City Center – Airport', stops: ['Central Bus Stand', 'MG Road', 'Indiranagar', 'Airport Road', 'Airport'], frequencyMins: 15, firstBus: '05:30', lastBus: '23:00' },
  { busNo: '335E', name: 'Ring Road Express', stops: ['Central', 'Electronic City', 'BTM Layout', 'Silk Board', 'Koramangala'], frequencyMins: 10, firstBus: '06:00', lastBus: '22:30' },
  { busNo: '201', name: 'North-South Corridor', stops: ['Yelahanka', 'HBR Layout', 'Kalyan Nagar', 'Lingarajapuram', 'Shivajinagar'], frequencyMins: 12, firstBus: '05:45', lastBus: '22:00' },
  { busNo: 'AC-7', name: 'Deluxe Express', stops: ['Majestic', 'Vidhana Soudha', 'Cubbon Park', 'Brigade Road', 'Koramangala'], frequencyMins: 20, firstBus: '07:00', lastBus: '21:00', isAC: true },
  { busNo: '500C', name: 'Outer Ring Road', stops: ['Hebbal', 'Mathikere', 'Rajajinagar', 'Yeshwanthpur', 'Peenya'], frequencyMins: 8, firstBus: '05:00', lastBus: '23:30' },
];

// ── Mock Metro Lines ─────────────────────────────────────────────────────────
const METRO_LINES = {
  blue:   { name: 'Blue Line', stations: ['MG Road', 'Trinity', 'Halasuru', 'Indiranagar', 'Domlur', 'Marathahalli'], interval: 5, firstTrain: '05:00', lastTrain: '23:00' },
  purple: { name: 'Purple Line', stations: ['Banaswadi', 'Swami Vivekananda Road', 'Baiyappanahalli', 'Indiranagar', 'Cubbon Park', 'Vidhana Soudha', 'Majestic', 'City Railway', 'Mysuru Road'], interval: 6, firstTrain: '05:00', lastTrain: '23:00' },
  green:  { name: 'Green Line', stations: ['Nagasandra', 'Dasarahalli', 'Jalahalli', 'Peenya', 'Yeshwanthpur', 'Majestic', 'National College', 'Jayanagar'], interval: 7, firstTrain: '05:30', lastTrain: '22:30' },
};

class TransitService {

  // ── Get bus routes between two points ─────────────────────────────────────
  async getBusRoutes(origin, destination) {
    const key = `bus:${origin.name || origin.lat}:${destination.name || destination.lat}`;
    const cached = cache.get(key);
    if (cached) return cached.value;

    // Simple heuristic: return 1-3 relevant routes
    // In production: query GTFS or city API with coordinates
    const routes = MOCK_BUS_NETWORK.slice(0, 3).map((bus, i) => ({
      busNo: bus.busNo,
      name:  bus.name,
      boardingStop: bus.stops[0],
      alightStop:   bus.stops[bus.stops.length - 1],
      frequencyMins: bus.frequencyMins,
      firstBus:  bus.firstBus,
      lastBus:   bus.lastBus,
      isAC:      bus.isAC || false,
      walkToBoardKm: 0.3 + i * 0.2,
      walkToDestKm:  0.4 + i * 0.1,
      routeDistanceKm: 4 + i * 2,
    }));

    cache.set(key, routes, CACHE_TTL.SCHEDULE);
    return routes;
  }

  // ── Get metro schedule for a station ─────────────────────────────────────
  async getMetroSchedule(stationName, direction = 'both') {
    const key = `metro:schedule:${stationName}:${direction}`;
    const cached = cache.get(key);
    if (cached) return cached.value;

    const now = new Date();
    const trains = this._generateMetroArrivals(stationName, now, 6);
    const result = { station: stationName, arrivals: trains, lastUpdated: now.toISOString() };

    cache.set(key, result, CACHE_TTL.ETA);
    return result;
  }

  // ── Get bus ETA for a stop ────────────────────────────────────────────────
  async getBusETA(stopName, busNo) {
    const key = cache.etaKey(stopName, busNo);
    const cached = cache.get(key);
    if (cached) return { ...cached.value, _cached: true };

    // Simulate live tracking (replace with city transit API)
    const minsToArrive = Math.floor(Math.random() * 12) + 1;
    const delay = Math.random() > 0.8 ? Math.floor(Math.random() * 8) + 1 : 0;

    const result = {
      busNo,
      stopName,
      nextArrivalMins: minsToArrive,
      delayMins: delay,
      isDelayed: delay > 0,
      status: delay > 0 ? `Delayed by ${delay} min` : 'On time',
      occupancy: ['Low', 'Medium', 'High'][Math.floor(Math.random() * 3)],
      alertMessage: delay > 5 ? `Bus ${busNo} delayed by ${delay} mins. Consider alternatives.` : null,
    };

    cache.set(key, result, CACHE_TTL.ETA);
    return result;
  }

  // ── Get live metro delays ─────────────────────────────────────────────────
  async getLiveDelays() {
    const key = 'metro:live-delays';
    const cached = cache.get(key);
    if (cached) return cached.value;

    const delays = Object.entries(METRO_LINES).map(([id, line]) => ({
      lineId: id,
      lineName: line.name,
      status: Math.random() > 0.75 ? 'delayed' : 'normal',
      delayMins: Math.random() > 0.75 ? Math.floor(Math.random() * 8) + 2 : 0,
      lastUpdated: new Date().toISOString(),
    }));

    cache.set(key, delays, CACHE_TTL.ETA);
    return delays;
  }

  // ── Alternative routes when delay > threshold ─────────────────────────────
  async getAlternativesOnDelay(currentRoute, delayMins, origin, destination) {
    if (delayMins < 8) return [];

    // Suggest alternatives
    const alts = [];
    if (currentRoute.modes.includes('metro')) {
      const buses = await this.getBusRoutes(origin, destination);
      alts.push({ type: 'bus', suggestion: `Take Bus ${buses[0]?.busNo} instead`, savesMins: Math.max(0, delayMins - 5) });
    }
    if (currentRoute.modes.includes('bus')) {
      alts.push({ type: 'auto', suggestion: 'Take an auto-rickshaw for faster arrival', savesMins: delayMins });
    }
    alts.push({ type: 'cab', suggestion: 'Book a cab for direct route', savesMins: delayMins + 3 });
    return alts;
  }

  // ── Nearby stations ───────────────────────────────────────────────────────
  async getNearbyStations(lat, lon, radiusKm = 2) {
    // Mock stations near a given point
    return [
      { id: 'metro-mg-road', name: 'MG Road Metro', type: 'metro', line: 'Blue', distanceKm: 0.6, walkMins: 8 },
      { id: 'bus-stop-central', name: 'Central Bus Stop',  type: 'bus',   distanceKm: 0.3, walkMins: 4 },
      { id: 'railway-main',    name: 'City Railway Station', type: 'train', distanceKm: 1.5, walkMins: 18 },
    ];
  }

  // ── Internal: generate arrival times ─────────────────────────────────────
  _generateMetroArrivals(station, from, count) {
    const arrivals = [];
    let t = new Date(from);
    for (let i = 0; i < count; i++) {
      t = new Date(t.getTime() + (5 + Math.random() * 2) * 60000);
      arrivals.push({
        line:      Object.values(METRO_LINES)[i % 3].name,
        platform:  (i % 2) + 1,
        arrivesAt: t.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        minsAway:  Math.round((t - from) / 60000),
        status:    Math.random() > 0.85 ? 'delayed' : 'on-time',
      });
    }
    return arrivals;
  }
}

module.exports = new TransitService();
