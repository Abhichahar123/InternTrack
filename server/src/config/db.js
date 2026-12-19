const mongoose = require('mongoose');

// Opens the connection to MongoDB. Mongoose keeps this one connection
// and reuses it for every model, so we only call this once at startup.
async function connectDB(uri) {
  const conn = await mongoose.connect(uri);
  console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
}

module.exports = connectDB;
