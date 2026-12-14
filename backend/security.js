const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const DEFAULT_ORIGINS = [
  'http://localhost:3000',
];

function getAllowedOrigins() {
  const configuredOrigins = process.env.APP_ORIGINS
    ?.split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  if (configuredOrigins?.length) return configuredOrigins;
  if (process.env.RENDER_EXTERNAL_URL) return [new URL(process.env.RENDER_EXTERNAL_URL).origin];
  return DEFAULT_ORIGINS;
}

function createCorsOptions() {
  const allowedOrigins = new Set(getAllowedOrigins());

  return {
    credentials: false,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Authorization', 'Content-Type'],
    maxAge: 600,
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin.replace(/\/$/, ''))) {
        callback(null, true);
        return;
      }

      const error = new Error('Origin is not allowed');
      error.status = 403;
      callback(error);
    },
  };
}

function createRateLimiter({ windowMs = 15 * 60 * 1000, limit = 120 } = {}) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: 'Too many requests. Please try again later.' },
  });
}

const authenticationLimiter = createRateLimiter({ limit: 10 });
const passwordChangeLimiter = createRateLimiter({ limit: 10 });
const registrationLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, limit: 5 });

function applyApiSecurity(app) {
  app.disable('x-powered-by');
  app.set('trust proxy', process.env.UDMS_GATEWAY === 'true' ? 'loopback' : false);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-site' } }));
  app.use(cors(createCorsOptions()));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const safe = ['GET', 'HEAD', 'OPTIONS'].includes(req.method);
    if (!safe && req.headers['sec-fetch-site'] === 'cross-site') {
      return res.status(403).json({ error: 'Cross-site requests are forbidden.' });
    }
    next();
  }, createRateLimiter());
}

module.exports = {
  applyApiSecurity,
  authenticationLimiter,
  createCorsOptions,
  createRateLimiter,
  getAllowedOrigins,
  passwordChangeLimiter,
  registrationLimiter,
};
