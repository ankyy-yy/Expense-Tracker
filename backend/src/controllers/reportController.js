const db = require('../config/db');

// Get Dashboard Summary Data
exports.getDashboardSummary = async (req, res) => {
  try {
    const userId = req.user.id;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonthNum = now.getMonth(); // 0-indexed

    const startOfMonth = new Date(currentYear, currentMonthNum, 1);
    const endOfMonth = new Date(currentYear, currentMonthNum + 1, 0, 23, 59, 59, 999);

    // 1. Fetch current month's expenses & incomes
    const expenses = await db.Expense.find({
      user: userId,
      date: {
        $gte: startOfMonth.toISOString(),
        $lte: endOfMonth.toISOString()
      }
    });

    const incomes = await db.Income.find({
      user: userId,
      date: {
        $gte: startOfMonth.toISOString(),
        $lte: endOfMonth.toISOString()
      }
    });

    // Calculate totals
    const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    const totalIncome = incomes.reduce((sum, inc) => sum + inc.amount, 0);
    const monthlyBalance = totalIncome - totalExpenses;

    // 2. Fetch all-time totals for overall balance representation
    const allExpenses = await db.Expense.find({ user: userId });
    const allIncomes = await db.Income.find({ user: userId });
    const allTimeExpensesTotal = allExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const allTimeIncomeTotal = allIncomes.reduce((sum, inc) => sum + inc.amount, 0);
    const overallBalance = allTimeIncomeTotal - allTimeExpensesTotal;

    // 3. Category breakdown for current month (Pie Chart)
    const categoryBreakdown = {};
    expenses.forEach(exp => {
      categoryBreakdown[exp.category] = (categoryBreakdown[exp.category] || 0) + exp.amount;
    });

    const pieChartData = Object.keys(categoryBreakdown).map(cat => ({
      name: cat,
      value: Math.round(categoryBreakdown[cat] * 100) / 100
    }));

    // 4. Past 6 Months History (Bar / Line Chart)
    const historyData = [];
    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(currentYear, currentMonthNum - i, 1);
      const year = targetDate.getFullYear();
      const month = targetDate.getMonth();
      const monthLabel = targetDate.toLocaleString('default', { month: 'short' });
      const monthKey = `${year}-${String(month + 1).padStart(2, '0')}`;

      const monthStart = new Date(year, month, 1).toISOString();
      const monthEnd = new Date(year, month + 1, 0, 23, 59, 59, 999).toISOString();

      const mExpenses = await db.Expense.find({
        user: userId,
        date: { $gte: monthStart, $lte: monthEnd }
      });
      const mIncomes = await db.Income.find({
        user: userId,
        date: { $gte: monthStart, $lte: monthEnd }
      });

      const mExpSum = mExpenses.reduce((sum, exp) => sum + exp.amount, 0);
      const mIncSum = mIncomes.reduce((sum, inc) => sum + inc.amount, 0);

      historyData.push({
        name: `${monthLabel} ${String(year).slice(-2)}`,
        income: Math.round(mIncSum * 100) / 100,
        expense: Math.round(mExpSum * 100) / 100,
        balance: Math.round((mIncSum - mExpSum) * 100) / 100,
        monthKey
      });
    }

    // 5. Recent transactions (combined list)
    const sortedExpenses = await db.Expense.find({ user: userId }).sort({ date: -1 }).limit(5);
    const sortedIncomes = await db.Income.find({ user: userId }).sort({ date: -1 }).limit(5);

    const combinedTransactions = [
      ...sortedExpenses.map(e => ({ ...e, type: 'expense' })),
      ...sortedIncomes.map(i => ({ ...i, type: 'income', category: i.source })) // Align fields
    ];

    combinedTransactions.sort((a, b) => new Date(b.date) - new Date(a.date));
    const recentTransactions = combinedTransactions.slice(0, 5);

    res.json({
      summary: {
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        monthlyBalance: Math.round(monthlyBalance * 100) / 100,
        overallBalance: Math.round(overallBalance * 100) / 100
      },
      pieChartData,
      historyData,
      recentTransactions
    });
  } catch (err) {
    console.error('Dashboard report error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get Full Report / Timeline Data
exports.getReportData = async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, format } = req.query;

    const query = { user: userId };
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate).toISOString();
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end.toISOString();
      }
    }

    // Get all transactions
    const sortedExpenses = await db.Expense.find(query).sort({ date: -1 });
    const sortedIncomes = await db.Income.find(query).sort({ date: -1 });

    const allExpenses = sortedExpenses.map(e => ({
      _id: e._id,
      date: e.date,
      amount: e.amount,
      category: e.category,
      description: e.description,
      type: 'expense'
    }));

    const allIncomes = sortedIncomes.map(i => ({
      _id: i._id,
      date: i.date,
      amount: i.amount,
      category: i.source,
      description: i.description,
      type: 'income'
    }));

    const transactions = [...allExpenses, ...allIncomes];
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Calculate totals
    const totalExpenses = allExpenses.reduce((sum, e) => sum + e.amount, 0);
    const totalIncome = allIncomes.reduce((sum, i) => sum + i.amount, 0);
    const netSavings = totalIncome - totalExpenses;

    // Categorized distribution
    const categoryDistribution = {};
    allExpenses.forEach(exp => {
      categoryDistribution[exp.category] = (categoryDistribution[exp.category] || 0) + exp.amount;
    });

    const categoryList = Object.keys(categoryDistribution).map(cat => ({
      category: cat,
      amount: Math.round(categoryDistribution[cat] * 100) / 100,
      percentage: totalExpenses > 0 ? Math.round((categoryDistribution[cat] / totalExpenses) * 10000) / 100 : 0
    }));

    res.json({
      summary: {
        totalIncome: Math.round(totalIncome * 100) / 100,
        totalExpenses: Math.round(totalExpenses * 100) / 100,
        netSavings: Math.round(netSavings * 100) / 100
      },
      categoryDistribution: categoryList,
      transactions
    });
  } catch (err) {
    console.error('Timeline report error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
