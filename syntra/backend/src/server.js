/**
 * SYNTRA Backend Server
 * Synchronizing every mode of transport
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Security & Middleware ───────────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false }));
app.use(compression());
app.use(morgan('dev'));
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept-Language'],
}));
app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use('/api/', apiLimiter);

// ─── Static Files (Frontend) ──────────────────────────────────────────────────
app.use(express.static(path.join(__dirname, '../public')));

// ─── i18n Middleware ──────────────────────────────────────────────────────────
const i18nMiddleware = require('./middleware/i18n');
app.use(i18nMiddleware);

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use('/api/routes',    require('./routes/routeRoutes'));
app.use('/api/transit',   require('./routes/transitRoutes'));
app.use('/api/safety',    require('./routes/safetyRoutes'));
app.use('/api/drivers',   require('./routes/driverRoutes'));
app.use('/api/eta',       require('./routes/etaRoutes'));
app.use('/api/users',     require('./routes/userRoutes'));
app.use('/api/cache',     require('./routes/cacheRoutes'));
app.use('/api/fares',     require('./routes/fareRoutes'));

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'SYNTRA Backend',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    language: req.language || 'en',
  });
});

// ─── Serve frontend for all other routes (SPA) ───────────────────────────────
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// ─── Global Error Handler ────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('[Error]', err.message);
  res.status(err.status || 500).json({
    error: err.message || 'Internal Server Error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════════╗
  ║   SYNTRA Backend running on :${PORT}     ║
  ║   Synchronizing every mode of transport║
  ╚════════════════════════════════════════╝
  `);
});

module.exports = app;
