// Entry point: load environment variables, connect to MongoDB, then start listening.
// dotenv must run first so every other file can read process.env values.
require('dotenv').config({ quiet: true });

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 5000;

async function start() {
  // Fail fast with a clear message instead of crashing later with a confusing error.
  const missing = ['MONGO_URI', 'JWT_SECRET'].filter((name) => !process.env[name]);
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(', ')}`);
    console.error('Copy server/.env.example to server/.env and fill in the values.');
    process.exit(1);
  }

  try {
    await connectDB(process.env.MONGO_URI);
    app.listen(PORT, () => {
      console.log(`InternTrack API running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    console.error('Is MongoDB running, and is MONGO_URI in server/.env correct?');
    process.exit(1);
  }
}

start();
