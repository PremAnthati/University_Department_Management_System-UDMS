const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const { applyApiSecurity } = require('../security');

dotenv.config();

const app = express();

applyApiSecurity(app);
app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.sendStatus(mongoose.connection.readyState === 1 ? 200 : 503);
});

// Routes
// Public endpoint – no auth required
app.get('/api/departments/public', async (req, res) => {
  try {
    const Department = require('./models/Department');
    const departments = await Department.find({ status: 'active' }).sort({ name: 1 });
    res.json(departments.map(d => d.name));
  } catch (error) {
    console.error('Error fetching departments:', error.message);
    res.json([
      'Computer Science', 'Electrical Engineering', 'Mechanical Engineering',
      'Civil Engineering', 'Business Administration', 'Information Technology',
      'Mathematics', 'Physics', 'Chemistry', 'Biology',
    ]);
  }
});

app.use('/api', require('./routes'));

app.get('/', (req, res) => {
  res.send('Admin Module Backend is running!');
});

// ✅ Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    error: err.status === 403 ? err.message : 'Internal server error',
  });
});

const port = process.env.ADMIN_API_PORT || 5050;

async function start() {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/university_system');
  await require('./middleware/auth').sessions.init();
  const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const bootstrapPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  if (bootstrapEmail || bootstrapPassword) {
    if (!bootstrapEmail || !bootstrapPassword || bootstrapPassword.length < 16 ||
        Buffer.byteLength(bootstrapPassword) > 72) throw new Error('Invalid bootstrap administrator configuration.');
    const Admin = require('./models/Admin');
    if (!await Admin.exists({})) {
      const password = await require('bcryptjs').hash(bootstrapPassword, 12);
      await Admin.create({ username: 'admin', email: bootstrapEmail.trim().toLowerCase(), password });
      console.log('Initial administrator account created.');
    }
  }
  app.listen(port, '127.0.0.1', () => console.log(`Admin API listening on port ${port}`));
}

start().catch(() => {
  console.error('Admin API could not initialize its database connection or indexes.');
  process.exit(1);
});
