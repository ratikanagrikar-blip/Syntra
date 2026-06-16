// src/routes/driverRoutes.js
const express = require('express');
const router  = express.Router();
const driverService = require('../services/driverService');

// GET /api/drivers
router.get('/', (req, res) => {
  const { womenVerified, vehicleType, minRating } = req.query;
  const data = driverService.getDrivers({
    womenVerified: womenVerified === 'true',
    vehicleType,
    minRating: minRating ? parseFloat(minRating) : undefined,
  });
  res.json({ success: true, data });
});

// GET /api/drivers/:id
router.get('/:id', (req, res) => {
  const driver = driverService.getDriver(req.params.id);
  if (!driver) return res.status(404).json({ error: 'Driver not found' });
  res.json({ success: true, data: driver });
});

// GET /api/drivers/:id/reviews
router.get('/:id/reviews', (req, res) => {
  const { page, limit, sortBy } = req.query;
  const data = driverService.getReviews(req.params.id, {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 10,
    sortBy,
  });
  if (data.error) return res.status(404).json(data);
  res.json({ success: true, data });
});

// POST /api/drivers/:id/reviews
router.post('/:id/reviews', (req, res) => {
  const result = driverService.addReview(req.params.id, req.body);
  if (result.error) return res.status(404).json(result);
  res.status(201).json({ success: true, data: result });
});

// POST /api/drivers/:id/report
router.post('/:id/report', (req, res) => {
  const result = driverService.reportDriver(req.params.id, req.body);
  if (result.error) return res.status(404).json(result);
  res.json({ success: true, data: result });
});

module.exports = router;
