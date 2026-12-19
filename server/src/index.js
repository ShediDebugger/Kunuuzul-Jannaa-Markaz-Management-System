require('dotenv').config();
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set and at least 32 characters long before starting the server');
}

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const pool = require('./config/db');

// Route imports
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const settingRoutes = require('./routes/settingRoutes');
const academicRoutes = require('./routes/academicRoutes');
const guardianRoutes = require('./routes/guardianRoutes');
const teacherRoutes = require('./routes/teacherRoutes');
const studentRoutes = require('./routes/studentRoutes');
const feeRoutes = require('./routes/feeRoutes');
const migrationRoutes = require('./routes/migrationRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const quranProgressRoutes = require('./routes/quranProgressRoutes');
const gradeRoutes = require('./routes/gradeRoutes');
const promotionRoutes = require('./routes/promotionRoutes');
const reportRoutes = require('./routes/reportRoutes');
const supporterRoutes = require('./routes/supporterRoutes');
const portalRoutes = require('./routes/portalRoutes');
const mediaRoutes = require('./routes/mediaRoutes');
const { errorResponse } = require('./utils/response');
const { activateDueSessionChanges } = require('./services/effectiveSessionService');
const { loginLimiter, apiLimiter } = require('./middleware/rateLimiters');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middlewares
app.use(helmet());
const configuredOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedOrigins = configuredOrigins.length > 0
  ? configuredOrigins
  : (process.env.NODE_ENV === 'production' ? [] : ['http://localhost:3000']);
app.use(cors({
  origin(origin, callback) {
    // Same-origin requests and non-browser clients send no Origin header.
    if (!origin) return callback(null, true);
    return callback(null, allowedOrigins.includes(origin));
  },
}));
app.use((req, res, next) => {
  const photoUploadRequest = ['POST', 'PUT'].includes(req.method) &&
    /^\/api\/(students|guardians)(\/|$)/.test(req.path);
  express.json({ limit: photoUploadRequest ? '8mb' : '100kb' })(req, res, next);
});

// API Health Check
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'OK', database: 'connected' });
  } catch (err) {
    console.error('Health check failed:', err);
    if (process.env.NODE_ENV === 'production') {
      return res.status(500).json({ status: 'error' });
    }
    res.status(500).json({ status: 'error', database: 'not connected', details: err.message });
  }
});

// Session activation scheduler: applies due session changes once at startup and
// then every 60 seconds. Runs are serialized so two runs never overlap, and a
// failure is logged without crashing the server.
const SESSION_ACTIVATION_INTERVAL_MS = 60 * 1000;
let sessionActivationRunning = false;

const runDueSessionActivation = async () => {
  if (sessionActivationRunning) return;
  sessionActivationRunning = true;
  try {
    await activateDueSessionChanges();
  } catch (error) {
    console.error('Failed to activate due session changes:', error);
  } finally {
    sessionActivationRunning = false;
  }
};

runDueSessionActivation();
setInterval(runDueSessionActivation, SESSION_ACTIVATION_INTERVAL_MS);

// Mount Routes
app.use('/api', apiLimiter);
app.use('/api/auth/login', loginLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/settings', settingRoutes);
app.use('/api/academics', academicRoutes);
app.use('/api/guardians', guardianRoutes);
app.use('/api/teachers', teacherRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/fees', feeRoutes);
app.use('/api/migration', migrationRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/quran-progress', quranProgressRoutes);
app.use('/api/grades', gradeRoutes);
app.use('/api/promotions', promotionRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/supporters', supporterRoutes);
app.use('/api/portal', portalRoutes);
app.use('/api/media', mediaRoutes);

// 404 Handler
app.use((req, res) => {
  return errorResponse(res, `Route ${req.method} ${req.originalUrl} not found`, 404);
});

// Global Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`KJM Server running on port ${PORT}`));
