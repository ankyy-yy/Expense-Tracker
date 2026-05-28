const mongoose = require('mongoose');

const ExpenseSchema = new mongoose.Schema({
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
  amount: {
    type: Number,
    required: true,
    min: 0.01
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  description: {
    type: String,
    trim: true
  },
  isRecurring: {
    type: Boolean,
    default: false
  },
  recurrenceFrequency: {
    type: String,
    enum: ['daily', 'weekly', 'monthly', 'none'],
    default: 'none'
  },
  recurringTemplateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'RecurringTransaction'
  }
}, {
  timestamps: true
});

module.exports = mongoose.models.Expense || mongoose.model('Expense', ExpenseSchema);
