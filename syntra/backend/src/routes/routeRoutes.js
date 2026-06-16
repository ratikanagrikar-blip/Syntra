// src/routes/routeRoutes.js
const express = require('express');
const router  = express.Router();
const ctrl    = require('../controllers/routeController');

router.post('/find',    ctrl.findRouteValidation, ctrl.findRoutes);
router.post('/compare', ctrl.compareRoutes);
router.get('/labels',   ctrl.getLabels);

module.exports = router;
