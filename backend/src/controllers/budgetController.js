const db = require('../config/db');

const parseMonthRange = (month) => {
  const [year, monthNum] = String(month).split('-').map(Number);
  const startOfMonth = new Date(year, monthNum - 1, 1);
  const endOfMonth = new Date(year, monthNum, 0, 23, 59, 59, 999);
  return { startOfMonth, endOfMonth };
};

const TOTAL_BUDGET_CATEGORY = '__TOTAL__';

const validateBudgetPayload = (req, res) => {
  const { category, amount, month } = req.body;

  if (!category || amount === undefined || !month) {
    res.status(400).json({ message: 'Category, Amount, and Month (YYYY-MM) are required' });
    return null;
  }

  const budgetVal = parseFloat(amount);
  if (Number.isNaN(budgetVal) || budgetVal < 0) {
    res.status(400).json({ message: 'Budget amount cannot be negative' });
    return null;
  }

  return {
    category: String(category).trim(),
    month: String(month).trim(),
    amount: budgetVal,
  };
};

// Create Budget (error if duplicate)
exports.createBudget = async (req, res) => {
  try {
    const payload = validateBudgetPayload(req, res);
    if (!payload) return;
    const { category, amount, month } = payload;

    const existing = await db.Budget.findOne({
      user: req.user.id,
      category,
      month
    });

    if (existing) {
      return res.status(409).json({ message: 'Budget for this category and month already exists' });
    }

    const budget = await db.Budget.create({
      user: req.user.id,
      category,
      amount,
      month
    });

    res.json(budget);
  } catch (err) {
    console.error('Create budget error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Upsert Budget (create if missing, otherwise update)
exports.upsertBudget = async (req, res) => {
  try {
    const payload = validateBudgetPayload(req, res);
    if (!payload) return;
    const { category, amount, month } = payload;

    let budget = await db.Budget.findOne({
      user: req.user.id,
      category,
      month
    });

    if (budget) {
      budget = await db.Budget.findByIdAndUpdate(
        budget._id,
        { amount },
        { new: true }
      );
    } else {
      budget = await db.Budget.create({
        user: req.user.id,
        category,
        amount,
        month
      });
    }

    res.json(budget);
  } catch (err) {
    console.error('Upsert budget error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get Budgets with current monthly spending details
exports.getBudgets = async (req, res) => {
  try {
    const month = req.query.month || new Date().toISOString().substring(0, 7); // Default to current YYYY-MM
    
    const { startOfMonth, endOfMonth } = parseMonthRange(month);

    // Budgets for this month (ONLY budgets that exist)
    const budgets = await db.Budget.find({ user: req.user.id, month }).lean();

    // Expenses for this month
    const expenses = await db.Expense.find({
      user: req.user.id,
      date: {
        $gte: startOfMonth.toISOString(),
        $lte: endOfMonth.toISOString()
      }
    }).lean();

    // Calculate total spending per category
    const spendingMap = {};
    let totalSpentAll = 0;
    expenses.forEach(exp => {
      totalSpentAll += exp.amount;
      if (spendingMap[exp.category] !== undefined) {
        spendingMap[exp.category] += exp.amount;
      } else {
        spendingMap[exp.category] = exp.amount; // Handle any historic category
      }
    });

    const budgetReport = budgets.map((b) => {
      const limit = b.amount ?? 0;
      const spent = b.category === TOTAL_BUDGET_CATEGORY ? totalSpentAll : (spendingMap[b.category] || 0);
      const remaining = limit - spent;
      return {
        id: b._id,
        category: b.category,
        limit,
        spent,
        remaining,
        exceeded: limit > 0 && spent > limit
      };
    });

    res.json(budgetReport);
  } catch (err) {
    console.error('Get budgets error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete Budget
exports.deleteBudget = async (req, res) => {
  try {
    const budgetId = req.params.id;
    const budget = await db.Budget.findById(budgetId);
    
    if (!budget) {
      return res.status(404).json({ message: 'Budget not found' });
    }

    if (String(budget.user) !== String(req.user.id)) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await db.Budget.findByIdAndDelete(budgetId);
    res.json({ message: 'Budget deleted successfully' });
  } catch (err) {
    console.error('Delete budget error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
