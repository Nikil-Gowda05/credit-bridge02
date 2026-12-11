const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const { authenticate } = require('./middleware/auth');
const authRoutes = require('./routes/authRoutes');
const profileRoutes = require('./routes/profileRoutes');
const transactionsRoutes = require('./routes/transactionsRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const reportsRoutes = require('./routes/reportsRoutes');
const dashboardController = require('./controllers/dashboardController');
const consentController = require('./controllers/consentController');

function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok', service: 'creditbridge-api' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/transactions', transactionsRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.get('/api/indicator', authenticate, dashboardController.getIndicator);
  app.use('/api/reports', reportsRoutes);
  app.get('/api/consent', authenticate, consentController.getConsent);
  app.put('/api/consent', authenticate, consentController.updateConsent);
  app.delete('/api/account', authenticate, consentController.deleteAccount);

  app.use((err, _req, res, _next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Uploaded file exceeds the 5 MB size limit.' });
    }
    console.error('Unhandled API Error:', err);
    return res.status(500).json({ error: 'An internal server error occurred.' });
  });

  return app;
}

module.exports = { createApp };
