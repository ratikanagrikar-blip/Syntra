/**
 * Driver Service
 * Handles driver profiles, user reviews/ratings, and verified driver matching.
 */

const { cache } = require('./cacheService');
const { v4: uuidv4 } = require('uuid');

// ── In-memory driver store (replace with MongoDB/PostgreSQL in production) ───
let DRIVERS = [
  {
    id: 'd1',
    name: 'Arun Kumar',
    phone: '+91-XXXXXXXX01',
    vehicleNo: 'KA01 AB 1234',
    vehicleType: 'auto',
    licenseNo: 'KA-01-20XX-XXXXX',
    rating: 4.9,
    trips: 3521,
    womenVerified: true,
    backgroundChecked: true,
    photo: 'https://lh3.googleusercontent.com/aida-public/AB6AXuDh3zZq96wYb',
    languages: ['Kannada', 'Hindi', 'English'],
    joinedYear: 2019,
    reviews: [],
  },
  {
    id: 'd2',
    name: 'Suresh Nair',
    phone: '+91-XXXXXXXX02',
    vehicleNo: 'KA02 CD 5678',
    vehicleType: 'cab',
    licenseNo: 'KA-02-20XX-XXXXX',
    rating: 4.8,
    trips: 2100,
    womenVerified: true,
    backgroundChecked: true,
    photo: null,
    languages: ['Malayalam', 'Kannada', 'English'],
    joinedYear: 2020,
    reviews: [],
  },
  {
    id: 'd3',
    name: 'Vijay Sharma',
    phone: '+91-XXXXXXXX03',
    vehicleNo: 'KA03 EF 9012',
    vehicleType: 'cab',
    licenseNo: 'KA-03-20XX-XXXXX',
    rating: 4.7,
    trips: 1800,
    womenVerified: false,
    backgroundChecked: true,
    photo: null,
    languages: ['Hindi', 'Kannada'],
    joinedYear: 2021,
    reviews: [],
  },
];

class DriverService {

  // ── Get driver profile ────────────────────────────────────────────────────
  getDriver(driverId) {
    const driver = DRIVERS.find(d => d.id === driverId);
    if (!driver) return null;
    return this._sanitize(driver);
  }

  // ── Get all drivers (optionally filter) ───────────────────────────────────
  getDrivers({ womenVerified, vehicleType, minRating } = {}) {
    let list = [...DRIVERS];
    if (womenVerified) list = list.filter(d => d.womenVerified);
    if (vehicleType)   list = list.filter(d => d.vehicleType === vehicleType);
    if (minRating)     list = list.filter(d => d.rating >= minRating);
    return list.map(d => this._sanitize(d));
  }

  // ── Submit a review ───────────────────────────────────────────────────────
  addReview(driverId, review) {
    const driver = DRIVERS.find(d => d.id === driverId);
    if (!driver) return { error: 'Driver not found' };

    const newReview = {
      id:        uuidv4(),
      userId:    review.userId || 'anonymous',
      userName:  review.userName || 'Traveller',
      rating:    Math.min(5, Math.max(1, Number(review.rating))),
      comment:   review.comment || '',
      tags:      review.tags || [],   // e.g. ['safe', 'polite', 'clean']
      tripDate:  review.tripDate || new Date().toISOString().split('T')[0],
      createdAt: new Date().toISOString(),
      isSafe:    review.isSafe !== false,
    };

    driver.reviews.push(newReview);

    // Recompute average rating
    const avg = driver.reviews.reduce((s, r) => s + r.rating, 0) / driver.reviews.length;
    driver.rating = parseFloat(avg.toFixed(2));
    driver.trips += 1;

    cache.del(`driver:${driverId}`);
    return { success: true, review: newReview, newRating: driver.rating };
  }

  // ── Get reviews for a driver ──────────────────────────────────────────────
  getReviews(driverId, { page = 1, limit = 10, sortBy = 'recent' } = {}) {
    const driver = DRIVERS.find(d => d.id === driverId);
    if (!driver) return { error: 'Driver not found' };

    let reviews = [...driver.reviews];
    if (sortBy === 'recent')     reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    if (sortBy === 'highest')    reviews.sort((a, b) => b.rating - a.rating);
    if (sortBy === 'lowest')     reviews.sort((a, b) => a.rating - b.rating);

    const start = (page - 1) * limit;
    return {
      driverId,
      total: reviews.length,
      page,
      limit,
      reviews: reviews.slice(start, start + limit),
      summary: this._reviewSummary(reviews),
    };
  }

  // ── Report a driver (misconduct) ──────────────────────────────────────────
  reportDriver(driverId, report) {
    const driver = DRIVERS.find(d => d.id === driverId);
    if (!driver) return { error: 'Driver not found' };

    const caseId = `DC-${Date.now()}`;
    console.log('[Driver Report]', { caseId, driverId, ...report });

    return {
      caseId,
      status: 'under_review',
      message: 'Your report has been received and is under review. Driver access may be temporarily restricted.',
      estimatedResponseHours: 24,
    };
  }

  // ── Internal helpers ──────────────────────────────────────────────────────
  _sanitize(driver) {
    const { phone, licenseNo, ...safe } = driver; // hide PII from public
    return safe;
  }

  _reviewSummary(reviews) {
    if (!reviews.length) return { avg: 0, total: 0, breakdown: {} };
    const avg = reviews.reduce((s, r) => s + r.rating, 0) / reviews.length;
    const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    reviews.forEach(r => { breakdown[Math.round(r.rating)] = (breakdown[Math.round(r.rating)] || 0) + 1; });
    const tagCounts = {};
    reviews.forEach(r => (r.tags || []).forEach(t => { tagCounts[t] = (tagCounts[t] || 0) + 1; }));
    return {
      avg: parseFloat(avg.toFixed(2)),
      total: reviews.length,
      breakdown,
      topTags: Object.entries(tagCounts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([tag, count]) => ({ tag, count })),
    };
  }
}

module.exports = new DriverService();
