const mongoose = require('mongoose');

let shutdownHandlersRegistered = false;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    console.error('Missing MONGODB_URI environment variable in .env');
    process.exit(1);
  }

  try {
    // Keep default Mongoose connection pool settings (appropriate for a long-running Express server on Atlas M0).
    // serverSelectionTimeoutMS: 5000 fails fast when Atlas IP whitelist or network configuration is wrong.
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });

    console.log(`Connected to MongoDB Atlas: ${conn.connection.host} (DB: ${conn.connection.name})`);

    if (!shutdownHandlersRegistered) {
      shutdownHandlersRegistered = true;
      const gracefulShutdown = async (signal) => {
        console.log(`Received ${signal}. Closing MongoDB Atlas connection...`);
        await mongoose.connection.close();
        process.exit(0);
      };
      process.on('SIGINT', () => gracefulShutdown('SIGINT'));
      process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    }

    return conn;
  } catch (error) {
    console.error('MongoDB Atlas connection failed:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
