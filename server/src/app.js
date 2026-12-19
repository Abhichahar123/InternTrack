// Builds and exports the Express app WITHOUT starting it.
// server.js starts it for real; the tests import it directly with Supertest.
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const authRoutes = require('./routes/authRoutes');
const applicationRoutes = require('./routes/applicationRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

// Allow the React dev server (a different origin) to call this API.
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// Parse JSON request bodies into req.body.
app.use(express.json());

// Log each request (method, URL, status, time) - skipped in tests to keep output clean.
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Simple endpoint to check that the API is up.
app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } });
});

app.use('/api/auth', authRoutes);
app.use('/api/applications', applicationRoutes);

// These two must come last: unknown routes -> 404, then every error -> errorHandler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
