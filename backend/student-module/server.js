const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { createServer } = require('http');
const { Server } = require('socket.io');
const { MemoryStore } = require('express-rate-limit');
const { isIP } = require('node:net');
const { sessions } = require('./middleware/auth');
const { applyApiSecurity, createCorsOptions, getAllowedOrigins } = require('../security');

dotenv.config();

const app = express();
const server = createServer(app);
const connections = new MemoryStore();
connections.init({ windowMs: 15 * 60 * 1000 });
const io = new Server(server, {
  async allowRequest(req, callback) {
    const origin = req.headers.origin;
    if (origin && !getAllowedOrigins().includes(origin)) return callback('Origin forbidden', false);
    const forwarded = req.headers['x-forwarded-for'];
    const ip = process.env.UDMS_GATEWAY === 'true' && isIP(forwarded)
      ? forwarded : req.socket.remoteAddress;
    try {
      const { totalHits } = await connections.increment(ip);
      callback(null, totalHits <= 30);
    } catch {
      callback('Connection unavailable', false);
    }
  },
  cors: createCorsOptions(),
});

applyApiSecurity(app);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Routes
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
// Alias /api/student/* to match frontend student-module api.ts endpoints
app.use('/api/student/dashboard', dashboardRoutes);
app.use('/api/student', authRoutes);
app.use('/api/student', dashboardRoutes);
app.use('/api/registration', require('./routes/registration'));
app.use('/api/notifications', require('./routes/notifications'));

// Health check
app.get('/health', (req, res) => {
  res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({
    status: mongoose.connection.readyState === 1 ? 'OK' : 'UNAVAILABLE',
    message: 'Student Module Backend is running',
    timestamp: new Date().toISOString(),
    version: '1.0.0'
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'University Student Access Module Backend',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      dashboard: '/api/dashboard'
    }
  });
});

// Socket.io for real-time notifications
io.use(async (socket, next) => {
  try {
    const session = await sessions.resolve(socket.request.headers);
    if (!session) return next(new Error('Authentication required'));
    socket.data.accountId = session.account._id;
    socket.data.expiresAt = session.expiresAt;
    next();
  } catch {
    next(new Error('Authentication required'));
  }
});

io.on('connection', (socket) => {
  socket.join(`student-${socket.data.accountId}`);
  const expiry = setTimeout(() => socket.disconnect(true), Math.max(0, socket.data.expiresAt - Date.now()));
  const revalidate = setInterval(async () => {
    try {
      if (await sessions.resolve(socket.request.headers)) return;
    } catch {
      // Close the connection if its session cannot be verified.
    }
    socket.disconnect(true);
  }, 15_000);
  socket.once('disconnect', () => {
    clearTimeout(expiry);
    clearInterval(revalidate);
  });
});

// Make io accessible in routes
app.set('io', io);

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : {}
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found'
  });
});

const port = process.env.STUDENT_API_PORT || 5004;

async function start() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/university_system');
  await sessions.init();
  server.listen(port, '127.0.0.1', () => console.log(`Student API listening on port ${port}`));
}

start().catch(() => {
  console.error('Student API could not initialize its database connection or indexes.');
  process.exit(1);
});
