const mongoose = require('mongoose');

const RecurringTransactionSchema = new mongoose.Schema({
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
  type: {
    type: String,
    enum: ['expense', 'income'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0.01
  },
  category: {
    type: String,
    required: true,
    trim: true // Represents 'category' for expenses and 'source' for income
  },
  description: {
    type: String,
    trim: true
  },
  frequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly'],
    required: true
  },
  startDate: {
    type: Date,
    required: true,
    default: Date.now
  },
  lastProcessedDate: {
    type: Date
  },
  nextDueDate: {
    type: Date,
    required: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.models.RecurringTransaction || mongoose.model('RecurringTransaction', RecurringTransactionSchema);
