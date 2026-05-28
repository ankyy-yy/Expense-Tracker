const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  categories: {
    type: [String],
    default: ['Food', 'Travel', 'Shopping', 'Bills', 'Health']
  },
  legacyId: {
    type: String,
    index: true,
    unique: true,
    sparse: true
  },
  incomeSources: {
    type: [String],
    default: ['Salary', 'Freelance', 'Investments', 'Gifts']
  },
  currency: {
    type: String,
    default: '$'
  }
}, {
  timestamps: true
});

module.exports = mongoose.models.User || mongoose.model('User', UserSchema);
