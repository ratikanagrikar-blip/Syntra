/**
 * Cache Service
 * Handles in-memory + persistent caching for offline / slow-network scenarios.
 * Routes, schedules, and fare tables are cached aggressively.
 */

const NodeCache = require('node-cache');
const fs = require('fs');
const path = require('path');

// In-memory cache: TTLs in seconds
const memCache = new NodeCache({ stdTTL: 600, checkperiod: 120, useClones: false });

// File-based persistent cache directory
const CACHE_DIR = path.join(__dirname, '../../.cache');
if (!fs.existsSync(CACHE_DIR)) fs.mkdirSync(CACHE_DIR, { recursive: true });

const CACHE_TTL = {
  ROUTE: 300,        // 5 min – route computations
  SCHEDULE: 1800,    // 30 min – bus/metro timetables
  FARE: 86400,       // 24 h  – auto/bus/train fares
  SAFETY: 3600,      // 1 h   – safety zone data
  DRIVER: 600,       // 10 min – driver info
  ETA: 60,           // 1 min – live ETAs
};

class CacheService {
  // ── Set ────────────────────────────────────────────────────────────────────
  set(key, value, ttl) {
    const effectiveTtl = ttl || CACHE_TTL.ROUTE;
    memCache.set(key, value, effectiveTtl);
    // Also persist to disk for offline use
    this._persistToDisk(key, value, effectiveTtl);
    return true;
  }

  // ── Get ────────────────────────────────────────────────────────────────────
  get(key) {
    // Try memory first
    const memVal = memCache.get(key);
    if (memVal !== undefined) return { value: memVal, source: 'memory' };

    // Fall back to disk
    const diskVal = this._readFromDisk(key);
    if (diskVal) {
      memCache.set(key, diskVal.value, diskVal.remainingTtl);
      return { value: diskVal.value, source: 'disk' };
    }
    return null;
  }

  // ── Delete ────────────────────────────────────────────────────────────────
  del(key) {
    memCache.del(key);
    const filePath = this._keyToPath(key);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }

  // ── Cache-aside helper ─────────────────────────────────────────────────────
  async getOrFetch(key, fetchFn, ttl) {
    const cached = this.get(key);
    if (cached) return { ...cached.value, _cached: true, _cacheSource: cached.source };
    const fresh = await fetchFn();
    this.set(key, fresh, ttl);
    return { ...fresh, _cached: false };
  }

  // ── Route-specific helpers ─────────────────────────────────────────────────
  routeKey(origin, destination, mode, womenMode = false) {
    return `route:${this._normalize(origin)}:${this._normalize(destination)}:${mode}:${womenMode ? 'w' : 'n'}`;
  }

  scheduleKey(routeId, date) {
    const day = (date || new Date()).toISOString().split('T')[0];
    return `schedule:${routeId}:${day}`;
  }

  fareKey(transport, distance) {
    const bucket = Math.ceil(distance / 2) * 2; // round up to 2 km bucket
    return `fare:${transport}:${bucket}km`;
  }

  etaKey(stopId, routeId) {
    return `eta:${stopId}:${routeId}`;
  }

  // ── Stats ─────────────────────────────────────────────────────────────────
  stats() {
    return {
      memoryKeys: memCache.keys().length,
      memoryStats: memCache.getStats(),
      diskFiles: fs.readdirSync(CACHE_DIR).length,
    };
  }

  // ── Internal Disk Helpers ─────────────────────────────────────────────────
  _persistToDisk(key, value, ttl) {
    try {
      const payload = {
        value,
        expiresAt: Date.now() + ttl * 1000,
      };
      fs.writeFileSync(this._keyToPath(key), JSON.stringify(payload));
    } catch (e) { /* non-fatal */ }
  }

  _readFromDisk(key) {
    try {
      const filePath = this._keyToPath(key);
      if (!fs.existsSync(filePath)) return null;
      const payload = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      const now = Date.now();
      if (payload.expiresAt < now) {
        fs.unlinkSync(filePath);
        return null;
      }
      return { value: payload.value, remainingTtl: Math.floor((payload.expiresAt - now) / 1000) };
    } catch (e) { return null; }
  }

  _keyToPath(key) {
    const safe = key.replace(/[^a-zA-Z0-9_\-.:]/g, '_');
    return path.join(CACHE_DIR, `${safe}.json`);
  }

  _normalize(str) {
    return str.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
  }
}

module.exports = { cache: new CacheService(), CACHE_TTL };
