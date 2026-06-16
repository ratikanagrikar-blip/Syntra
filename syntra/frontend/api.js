/**
 * SYNTRA API Bridge  —  frontend/api.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Drop this file in your frontend/ folder.
 * Add <script src="../api.js"></script> to every HTML page before </body>.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const BASE_URL = 'https://syntra-production-ccb0.up.railway.app/api'; // ← change to your deployed URL

// ── Language helper ───────────────────────────────────────────────────────────
function getLang() {
  return localStorage.getItem('syntra_lang') ||
    (navigator.language || 'en').split('-')[0] || 'en';
}

// ── Core fetch with offline fallback ─────────────────────────────────────────
async function apiFetch(path, options = {}) {
  const sep = path.includes('?') ? '&' : '?';
  const url = `${BASE_URL}${path}${sep}lang=${getLang()}`;
  try {
    const res = await fetch(url, {
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
      ...options,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch (err) {
    // ── Offline fallback ──────────────────────────────────────────────────────
    const offlineData = JSON.parse(localStorage.getItem('syntra_offline') || '{}');
    const key = path.split('?')[0];
    if (offlineData[key]) {
      console.warn('[SYNTRA] Offline — serving cached data for', key);
      return { success: true, data: offlineData[key], _offline: true };
    }
    console.error('[SYNTRA] Request failed and no offline data:', path, err.message);
    throw err;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
const SyntraAPI = {

  // ── ROUTES ─────────────────────────────────────────────────────────────────

  /**
   * Find best routes between two points.
   * @param {string|Object} origin       - "MG Road" or {name, lat, lon}
   * @param {string|Object} destination  - "Electronic City" or {name, lat, lon}
   * @param {boolean} womenMode          - activate women safety routing
   * @param {string}  prioritize         - recommended|fastest|cheapest|greenest|safest|comfort
   */
  async findRoutes(origin, destination, womenMode = false, prioritize = 'recommended') {
    return apiFetch('/routes/find', {
      method: 'POST',
      body: JSON.stringify({ origin, destination, womenMode, preferences: { prioritize } }),
    });
  },

  async compareRoutes(origin, destination) {
    return apiFetch('/routes/compare', {
      method: 'POST',
      body: JSON.stringify({ origin, destination }),
    });
  },

  // ── TRANSIT ────────────────────────────────────────────────────────────────

  /** Live ETA for a bus at a named stop */
  async getBusETA(stopName, busNo) {
    return apiFetch(`/transit/bus-eta?stop=${encodeURIComponent(stopName)}&busNo=${encodeURIComponent(busNo)}`);
  },

  /** Next metro arrivals at a station */
  async getMetroSchedule(station) {
    return apiFetch(`/transit/metro-schedule?station=${encodeURIComponent(station)}`);
  },

  /** All metro / bus live delays — shown on home screen "Live Updates" */
  async getLiveDelays() {
    return apiFetch('/transit/live-delays');
  },

  /** Nearest metro, bus stops, and train stations */
  async getNearbyStations(lat, lon, radiusKm = 2) {
    return apiFetch(`/transit/nearby-stations?lat=${lat}&lon=${lon}&radius=${radiusKm}`);
  },

  /** Bus numbers and routes between two points */
  async getBusRoutes(origin, destination) {
    return apiFetch(`/transit/bus-routes?origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`);
  },

  // ── FARES ──────────────────────────────────────────────────────────────────

  /**
   * Government-approved fare estimate.
   * Auto-rickshaw response includes antiSurgeNote (max legal fare).
   * @param {string} mode     - auto|metro|bus|cab|train|walk
   * @param {number} distKm   - distance in km
   * @param {string} city     - bengaluru|delhi|mumbai|nagpur etc.
   */
  async estimateFare(mode, distKm, city = '') {
    return apiFetch(`/fares/estimate?mode=${mode}&distance=${distKm}&city=${city}`);
  },

  /**
   * Full journey fare breakdown for all legs.
   * @param {Array}  legs  - [{mode, distanceKm, from, to}, ...]
   */
  async journeyFareBreakdown(legs, city = '') {
    return apiFetch('/fares/journey', {
      method: 'POST',
      body: JSON.stringify({ legs, city }),
    });
  },

  /** Report a driver / auto for overcharging */
  async reportOvercharge(data) {
    return apiFetch('/fares/report-overcharge', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  // ── SAFETY ─────────────────────────────────────────────────────────────────

  /** Nearby police stations (used in Women Safety Mode) */
  async getPoliceStations(lat, lon, radiusKm = 5) {
    return apiFetch(`/safety/police-stations?lat=${lat}&lon=${lon}&radius=${radiusKm}`);
  },

  /** Verified safe drivers (Women Safety Mode) */
  async getVerifiedDrivers(womenMode = true) {
    return apiFetch(`/safety/verified-drivers?womenMode=${womenMode}`);
  },

  /** Trigger SOS — alerts contacts + police */
  async triggerSOS(userId, location, emergencyContacts = []) {
    return apiFetch('/safety/sos', {
      method: 'POST',
      body: JSON.stringify({ userId, location, emergencyContacts }),
    });
  },

  /** Cancel an active SOS */
  async cancelSOS(sosId, userId) {
    return apiFetch('/safety/sos/cancel', {
      method: 'POST',
      body: JSON.stringify({ sosId, userId }),
    });
  },

  /** File a safety / misconduct report */
  async fileSafetyReport(data) {
    return apiFetch('/safety/report', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  /** Safety tips by transport mode */
  async getSafetyTips(mode = 'general') {
    return apiFetch(`/safety/tips?mode=${mode}`);
  },

  // ── ETA ────────────────────────────────────────────────────────────────────

  /** Predict full journey ETA with per-leg delays and notifications */
  async predictETA(route, departureTime) {
    return apiFetch('/eta/predict', {
      method: 'POST',
      body: JSON.stringify({ route, departureTime }),
    });
  },

  /** Check for delay updates mid-journey */
  async monitorDelay(journeyId, currentLegIndex, route) {
    return apiFetch('/eta/monitor', {
      method: 'POST',
      body: JSON.stringify({ journeyId, currentLegIndex, route }),
    });
  },

  /** Subscribe to "Bus X arriving in N mins" notifications */
  async subscribeArrivalAlert(userId, stopName, busNo, notifyMinsBefore = 3) {
    return apiFetch('/eta/subscribe', {
      method: 'POST',
      body: JSON.stringify({ userId, stopName, busNo, notifyMinsBefore }),
    });
  },

  // ── DRIVERS ────────────────────────────────────────────────────────────────

  /** Get full driver profile */
  async getDriver(driverId) {
    return apiFetch(`/drivers/${driverId}`);
  },

  /** Get paginated reviews for a driver */
  async getDriverReviews(driverId, page = 1, sortBy = 'recent') {
    return apiFetch(`/drivers/${driverId}/reviews?page=${page}&sortBy=${sortBy}`);
  },

  /**
   * Submit a trip review for a driver.
   * @param {string} driverId
   * @param {Object} review - { rating, comment, tags[], userName, userId }
   */
  async submitReview(driverId, review) {
    return apiFetch(`/drivers/${driverId}/reviews`, {
      method: 'POST',
      body: JSON.stringify(review),
    });
  },

  /** Report driver misconduct */
  async reportDriver(driverId, report) {
    return apiFetch(`/drivers/${driverId}/report`, {
      method: 'POST',
      body: JSON.stringify(report),
    });
  },

  // ── USERS ──────────────────────────────────────────────────────────────────

  /** Load user profile, stats, badges, travel history */
  async getUser(userId) {
    return apiFetch(`/users/${userId}`);
  },

  /** Toggle women mode or change language */
  async updatePreferences(userId, prefs) {
    return apiFetch(`/users/${userId}/preferences`, {
      method: 'PATCH',
      body: JSON.stringify(prefs),
    });
  },

  /** Add an emergency contact to a user's profile */
  async addEmergencyContact(userId, contact) {
    return apiFetch(`/users/${userId}/emergency-contacts`, {
      method: 'POST',
      body: JSON.stringify(contact),
    });
  },

  /** Remove an emergency contact */
  async removeEmergencyContact(userId, contactId) {
    return apiFetch(`/users/${userId}/emergency-contacts/${contactId}`, {
      method: 'DELETE',
    });
  },

  /** Log a completed trip to the user's travel history */
  async logTrip(userId, trip) {
    return apiFetch(`/users/${userId}/history`, {
      method: 'POST',
      body: JSON.stringify(trip),
    });
  },

  /** Get user's travel history */
  async getTravelHistory(userId) {
    return apiFetch(`/users/${userId}/history`);
  },

  // ── OFFLINE / CACHE ────────────────────────────────────────────────────────

  /**
   * Prefetch all data needed to run offline.
   * Call this once on app launch while network is available.
   * @param {string} city  - city slug for fare tables
   */
  async prefetchOfflineData(city = 'bengaluru') {
    try {
      const offlineData = await apiFetch(`/cache/offline-data?city=${city}`);
      localStorage.setItem('syntra_offline', JSON.stringify(offlineData.data));
      localStorage.setItem('syntra_offline_at', new Date().toISOString());
      console.log('[SYNTRA] Offline data cached ✓');
      return true;
    } catch (e) {
      console.warn('[SYNTRA] Could not prefetch offline data:', e.message);
      return false;
    }
  },

  // ── LANGUAGE ───────────────────────────────────────────────────────────────

  setLanguage(lang) {
    localStorage.setItem('syntra_lang', lang);
    document.documentElement.lang = lang;
  },

  getLanguage: getLang,

  SUPPORTED_LANGS: {
    en: 'English',
    hi: 'हिंदी',
    mr: 'मराठी',
    ta: 'தமிழ்',
    te: 'తెలుగు',
    bn: 'বাংলা',
    kn: 'ಕನ್ನಡ',
    gu: 'ગુજરાતી',
  },

  // ── HELPERS ────────────────────────────────────────────────────────────────

  /** Show a toast notification in the UI */
  showToast(title, body, durationMs = 5000, type = 'info') {
    const colors = { info: '#381932', warning: '#b45309', error: '#ba1a1a', success: '#166534' };
    const toast = document.createElement('div');
    toast.style.cssText = `
      position:fixed; top:80px; left:50%; transform:translateX(-50%);
      background:${colors[type] || colors.info}; color:white;
      padding:14px 20px; border-radius:16px; z-index:99999;
      max-width:340px; width:90%; box-shadow:0 8px 24px rgba(0,0,0,.3);
      font-family:'Plus Jakarta Sans',sans-serif; font-size:14px; line-height:1.4;
      animation: slideDown .3s ease;
    `;
    toast.innerHTML = `<strong>${title}</strong>${body ? `<br><span style="opacity:.85">${body}</span>` : ''}`;
    document.body.appendChild(toast);
    setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity .3s'; setTimeout(() => toast.remove(), 300); }, durationMs);
    return toast;
  },

  /** Get current GPS position as a promise */
  async getCurrentLocation() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) return reject(new Error('Geolocation not supported'));
      navigator.geolocation.getCurrentPosition(
        pos => resolve({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
        err => reject(err),
        { timeout: 8000, enableHighAccuracy: true }
      );
    });
  },
};

// ── Auto-prefetch on load ─────────────────────────────────────────────────────
window.addEventListener('load', () => {
  // Non-blocking — runs in background
  SyntraAPI.prefetchOfflineData(localStorage.getItem('syntra_city') || 'bengaluru');
});

// ── Expose globally ───────────────────────────────────────────────────────────
window.SyntraAPI = SyntraAPI;
