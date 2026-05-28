const mongoose = require('mongoose');

const BudgetSchema = new mongoose.Schema({
  legacyId: {
    type: String,
    index: true,
    unique: true,
    sparse: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  month: {
    type: String,
    required: true,
    trim: true // e.g. "2026-05"
  }
}, {
  timestamps: true
});

// Ensure a user can only have one budget per category per month
BudgetSchema.index({ user: 1, category: 1, month: 1 }, { unique: true });

module.exports = mongoose.models.Budget || mongoose.model('Budget', BudgetSchema);
