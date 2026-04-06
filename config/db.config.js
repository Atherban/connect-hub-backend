const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('MongoDB connected');
  } catch (err) {
    throw new Error(`MongoDB connection error: ${err.message}`);
  }
};

module.exports = connectDB;
