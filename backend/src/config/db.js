const mongoose = require('mongoose');
const jsonDb = require('../services/jsonDbService');

let useJsonDb = false;

const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log('⚠️  No MONGODB_URI provided in .env. Falling back to local JSON database mode.');
    useJsonDb = true;
    return;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 2000 // Fast timeout
    });
    console.log('🚀 Connected to MongoDB successfully.');
  } catch (err) {
    console.error('❌ Failed to connect to MongoDB:', err.message);
    console.log('⚠️  Falling back to local JSON database mode.');
    useJsonDb = true;
  }
};

const getModel = (name) => {
  if (useJsonDb) {
    return jsonDb[name];
  }
  return require(`../models/${name}`);
};

module.exports = {
  connectDB,
  isJsonDb: () => useJsonDb,
  get User() { return getModel('User'); },
  get Expense() { return getModel('Expense'); },
  get Income() { return getModel('Income'); },
  get Budget() { return getModel('Budget'); },
  get Notification() { return getModel('Notification'); },
  get RecurringTransaction() { return getModel('RecurringTransaction'); }
};
