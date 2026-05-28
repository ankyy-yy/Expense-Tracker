const db = require('../config/db');
const { syncRecurringTemplateForTransaction } = require('../services/recurring');

// Helper to check budget and generate alert
const checkBudgetAlert = async (userId, category, dateStr) => {
  try {
    const date = new Date(dateStr);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const monthKey = `${year}-${month}`; // YYYY-MM

    // 1. Get budget for category
    const budget = await db.Budget.findOne({ user: userId, category, month: monthKey });
    if (!budget) return; // No budget set for this category

    // 2. Get total expenses for this category in the month
    const startOfMonth = new Date(year, date.getMonth(), 1);
    const endOfMonth = new Date(year, date.getMonth() + 1, 0, 23, 59, 59, 999);

    const expenses = await db.Expense.find({
      user: userId,
      category,
      date: { $gte: startOfMonth.toISOString(), $lte: endOfMonth.toISOString() }
    });

    const totalSpent = expenses.reduce((sum, exp) => sum + exp.amount, 0);

    // 3. Check if spent exceeds budget
    if (totalSpent > budget.amount) {
      const message = `Budget Exceeded! You spent ${totalSpent} on "${category}" in ${monthKey}, exceeding your budget of ${budget.amount}.`;
      
      // Check if notification already exists to avoid duplication
      const existingNotif = await db.Notification.findOne({
        user: userId,
        type: 'budget_alert',
        message: { $regex: category } // check if category is in message
      });

      if (!existingNotif) {
        await db.Notification.create({
          user: userId,
          type: 'budget_alert',
          message
        });
      }
    }
  } catch (err) {
    console.error('Error checking budget alert:', err);
  }
};

// Create Expense
exports.createExpense = async (req, res) => {
  try {
    const { amount, category, date, description, isRecurring, recurrenceFrequency } = req.body;

    if (!amount || !category) {
      return res.status(400).json({ message: 'Amount and Category are required' });
    }

    const expenseDate = date ? new Date(date).toISOString() : new Date().toISOString();
    const recurring = Boolean(isRecurring);
    const frequency = recurring ? (recurrenceFrequency || 'monthly') : 'none';

    let expense = await db.Expense.create({
      user: req.user.id,
      amount: parseFloat(amount),
      category,
      date: expenseDate,
      description: description || '',
      isRecurring: recurring,
      recurrenceFrequency: frequency
    });

    const template = await syncRecurringTemplateForTransaction({
      userId: req.user.id,
      type: 'expense',
      amount: expense.amount,
      category: expense.category,
      description: expense.description,
      date: expense.date,
      isRecurring: recurring,
      frequency,
      existingTemplateId: null
    });

    if (template) {
      expense = await db.Expense.findByIdAndUpdate(
        expense._id,
        { recurringTemplateId: template._id },
        { new: true }
      );
    }

    // Check budget alert
    await checkBudgetAlert(req.user.id, category, expense.date);

    res.status(201).json(expense);
  } catch (err) {
    console.error('Create expense error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get All Expenses (with search & filtering)
exports.getExpenses = async (req, res) => {
  try {
    const { category, startDate, endDate, search, sortBy, limit } = req.query;
    
    // Build query
    const query = { user: req.user.id };

    if (category) {
      query.category = category;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate).toISOString();
      }
      if (endDate) {
        // Set to end of the day
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end.toISOString();
      }
    }

    if (search) {
      query.description = { $regex: search, $options: 'i' };
    }

    // Determine sorting
    let sortOptions = { date: -1 }; // default: newest first
    if (sortBy === 'date_asc') {
      sortOptions = { date: 1 };
    } else if (sortBy === 'amount_desc') {
      sortOptions = { amount: -1 };
    } else if (sortBy === 'amount_asc') {
      sortOptions = { amount: 1 };
    }

    const finalExpenses = limit
      ? await db.Expense.find(query).sort(sortOptions).limit(parseInt(limit))
      : await db.Expense.find(query).sort(sortOptions);

    res.json(finalExpenses);
  } catch (err) {
    console.error('Get expenses error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update Expense
exports.updateExpense = async (req, res) => {
  try {
    const { amount, category, date, description, isRecurring, recurrenceFrequency } = req.body;
    const expenseId = req.params.id;

    // Check if expense exists and belongs to user
    const expense = await db.Expense.findById(expenseId);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (String(expense.user) !== String(req.user.id)) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const recurring = isRecurring !== undefined ? Boolean(isRecurring) : expense.isRecurring;
    const frequency = recurring
      ? (recurrenceFrequency && recurrenceFrequency !== 'none' ? recurrenceFrequency : expense.recurrenceFrequency)
      : 'none';

    const updates = {
      amount: amount ? parseFloat(amount) : expense.amount,
      category: category || expense.category,
      date: date ? new Date(date).toISOString() : expense.date,
      description: description !== undefined ? description : expense.description,
      isRecurring: recurring,
      recurrenceFrequency: frequency
    };

    const template = await syncRecurringTemplateForTransaction({
      userId: req.user.id,
      type: 'expense',
      amount: updates.amount,
      category: updates.category,
      description: updates.description,
      date: updates.date,
      isRecurring: recurring,
      frequency,
      existingTemplateId: expense.recurringTemplateId
    });

    if (template) {
      updates.recurringTemplateId = template._id;
    }

    const updatedExpense = await db.Expense.findByIdAndUpdate(expenseId, updates, { new: true });
    
    // Check budget alert
    await checkBudgetAlert(req.user.id, updatedExpense.category, updatedExpense.date);

    res.json(updatedExpense);
  } catch (err) {
    console.error('Update expense error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete Expense
exports.deleteExpense = async (req, res) => {
  try {
    const expenseId = req.params.id;

    // Check if expense exists
    const expense = await db.Expense.findById(expenseId);
    if (!expense) {
      return res.status(404).json({ message: 'Expense not found' });
    }

    if (String(expense.user) !== String(req.user.id)) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    if (expense.recurringTemplateId) {
      await db.RecurringTransaction.findByIdAndDelete(expense.recurringTemplateId);
    }

    await db.Expense.findByIdAndDelete(expenseId);
    res.json({ message: 'Expense removed' });
  } catch (err) {
    console.error('Delete expense error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
