const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimiter');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { hasNoSqlOperators } = require('./utils/validators');

const authRoutes = require('./routes/authRoutes');
const scanRoutes = require('./routes/scanRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
  })
);

const allowedOrigins = config.clientUrl
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const VERCEL_ORIGIN_REGEX = /^https:\/\/secure[a-z0-9-]*\.vercel\.app$/i;

app.use(
  cors({
    origin: (origin, callback) => {
      const normalized = origin ? origin.replace(/\/+$/, '') : '';
      if (
        !origin ||
        allowedOrigins.includes(normalized) ||
        allowedOrigins.includes('*') ||
        VERCEL_ORIGIN_REGEX.test(normalized)
      ) {
        return callback(null, true);
      }
      const err = new Error(`CORS policy: Origin ${origin} not allowed`);
      err.statusCode = 403;
      return callback(err);
    },
    credentials: true
  })
);

app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: false, limit: '512kb' }));

// Guard against NoSQL operator injection in request payloads
app.use((req, res, next) => {
  if (hasNoSqlOperators(req.body) || hasNoSqlOperators(req.query) || hasNoSqlOperators(req.params)) {
    return res.status(400).json({ success: false, message: 'Invalid request payload.' });
  }
  return next();
});

app.use('/api', apiLimiter);

app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'SecureCode AI API',
    status: 'operational',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/scans', scanRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

