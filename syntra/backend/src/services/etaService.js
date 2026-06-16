/**
 * ETA Prediction Service
 * - Real-time ETA for each leg of the journey
 * - Delay detection and push notifications
 * - Alternative route suggestions when wait time is excessive
 */

const { cache, CACHE_TTL } = require('./cacheService');
const transitService = require('./transitService');

// Delay threshold above which alternatives are suggested (minutes)
const SUGGEST_ALTERNATIVES_AFTER = 8;

class ETAService {

  // ── Predict ETA for a full journey ────────────────────────────────────────
  async predictJourneyETA(route, departureTime) {
    const depart = departureTime ? new Date(departureTime) : new Date();
    let cursor = new Date(depart);
    const legETAs = [];

    for (const leg of route.legs) {
      const speedKmH = this._modeSpeed(leg.mode);
      const travelMins = (leg.distanceKm / speedKmH) * 60;

      // Check for live delays on this mode
      const delay = await this._getLiveDelay(leg);

      const legStart  = new Date(cursor);
      cursor = new Date(cursor.getTime() + (travelMins + delay.delayMins) * 60000);

      legETAs.push({
        mode: leg.mode,
        from: leg.from,
        to:   leg.to,
        distanceKm: leg.distanceKm,
        departsAt:  legStart.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        arrivesAt:  cursor.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        travelMins: Math.round(travelMins),
        delayMins:  delay.delayMins,
        delayReason: delay.reason,
        isDelayed:  delay.delayMins > 0,
        busNo:      leg.busNo || null,
        stopName:   leg.stopName || null,
        frequency:  leg.frequency || null,
        onTimeProb: delay.onTimeProb,
      });
    }

    const arrival = cursor;
    const totalMins = Math.round((arrival - depart) / 60000);
    const totalDelay = legETAs.reduce((s, l) => s + l.delayMins, 0);

    const result = {
      departureTime:  depart.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      estimatedArrival: arrival.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      totalMinutes:   totalMins,
      totalDelayMins: totalDelay,
      isDelayed:      totalDelay > 0,
      legs:           legETAs,
      notifications:  this._buildNotifications(legETAs),
      alternatives:   totalDelay >= SUGGEST_ALTERNATIVES_AFTER ? this._buildAlternatives(route, totalDelay) : [],
    };

    cache.set(`eta:journey:${route.id}`, result, CACHE_TTL.ETA);
    return result;
  }

  // ── Get ETA for a single bus stop ─────────────────────────────────────────
  async getStopETA(stopName, busNo) {
    return transitService.getBusETA(stopName, busNo);
  }

  // ── Live delay monitor (poll this periodically) ───────────────────────────
  async monitorDelay(journeyId, currentLegIndex, route) {
    const leg = route.legs[currentLegIndex];
    if (!leg) return { status: 'completed' };

    const delay = await this._getLiveDelay(leg);
    const shouldSuggestAlt = delay.delayMins >= SUGGEST_ALTERNATIVES_AFTER;

    return {
      journeyId,
      currentLeg: currentLegIndex,
      delay,
      shouldSuggestAlternatives: shouldSuggestAlt,
      alternatives: shouldSuggestAlt ? this._buildAlternatives(route, delay.delayMins) : [],
      notification: delay.delayMins > 3 ? {
        title: `⚠️ Delay Alert: ${leg.mode === 'metro' ? 'Metro' : `Bus ${leg.busNo}`}`,
        body: `${delay.reason}. Expected delay: ${delay.delayMins} min.`,
        type: 'delay_alert',
        severity: delay.delayMins > 10 ? 'high' : 'medium',
      } : null,
    };
  }

  // ── Subscription: notify when bus/metro is X mins away ───────────────────
  async subscribeArrivalAlert(userId, stopName, busNo, notifyMinsBefore = 3) {
    const subId = `sub-${userId}-${busNo}-${Date.now()}`;
    // In production: store in Redis, trigger via WebSocket / FCM
    return {
      subscriptionId: subId,
      message: `You will be notified when Bus ${busNo} is ${notifyMinsBefore} mins away from ${stopName}.`,
    };
  }

  // ── Internal helpers ──────────────────────────────────────────────────────

  _modeSpeed(mode) {
    const speeds = { walk: 5, cycle: 15, metro: 35, bus: 18, auto: 22, cab: 28, train: 60 };
    return speeds[mode] || 20;
  }

  async _getLiveDelay(leg) {
    // Simulate live API / GTFS-RT data
    const rand = Math.random();
    if (rand > 0.80) {
      const mins = Math.floor(Math.random() * 12) + 2;
      const reasons = {
        metro: ['Track maintenance', 'Signal failure', 'Passenger incident'],
        bus:   ['Heavy traffic', 'Route diversion', 'Previous trip delay'],
        train: ['Unscheduled halt', 'Engine issue', 'Platform congestion'],
      };
      const reasonList = reasons[leg.mode] || ['Operational delay'];
      return {
        delayMins: mins,
        reason: reasonList[Math.floor(Math.random() * reasonList.length)],
        onTimeProb: Math.round((1 - rand) * 100),
      };
    }
    return { delayMins: 0, reason: null, onTimeProb: 95 };
  }

  _buildNotifications(legETAs) {
    const notifs = [];
    legETAs.forEach(leg => {
      if (leg.isDelayed) {
        notifs.push({
          type: 'delay',
          message: `${leg.mode === 'metro' ? 'Metro' : `Bus ${leg.busNo || ''}`} on leg "${leg.from} → ${leg.to}" delayed by ${leg.delayMins} min. (${leg.delayReason})`,
          severity: leg.delayMins > 8 ? 'high' : 'medium',
        });
      }
      if (leg.mode === 'bus' && leg.frequency) {
        notifs.push({
          type: 'reminder',
          message: `Bus ${leg.busNo} at ${leg.stopName || leg.from} every ${leg.frequency} mins. Board at: ${leg.departsAt}`,
          severity: 'info',
        });
      }
    });
    return notifs;
  }

  _buildAlternatives(route, delayMins) {
    const alts = [];
    if (route.modes?.includes('metro') || route.modes?.includes('bus')) {
      alts.push({ type: 'cab',   label: '🚕 Book a Cab',       saving: `~${Math.max(0, delayMins - 5)} min faster`, costDelta: '+₹40–80' });
      alts.push({ type: 'auto',  label: '🛺 Take an Auto',      saving: `~${Math.max(0, delayMins - 8)} min faster`, costDelta: '+₹20–40' });
    }
    if (route.modes?.includes('cab')) {
      alts.push({ type: 'metro', label: '🚇 Try Metro instead', saving: 'Avoid traffic', costDelta: '-₹50–90' });
    }
    return alts;
  }
}

module.exports = new ETAService();
