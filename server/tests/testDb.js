// Shared helpers so every test file runs against its own throwaway in-memory MongoDB.
// Nothing touches a real database and no .env file is needed.
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

// The app signs and verifies JWTs with this value during tests.
process.env.JWT_SECRET = 'test-jwt-secret';

let mongoServer;

async function connect() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
}

// Empty every collection so tests do not affect each other.
async function clear() {
  const collections = Object.values(mongoose.connection.collections);
  for (const collection of collections) {
    await collection.deleteMany({});
  }
}

async function close() {
  await mongoose.disconnect();
  await mongoServer.stop();
}

module.exports = { connect, clear, close };
