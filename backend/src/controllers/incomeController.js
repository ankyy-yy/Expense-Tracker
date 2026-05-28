const db = require('../config/db');
const { syncRecurringTemplateForTransaction } = require('../services/recurring');

// Create Income
exports.createIncome = async (req, res) => {
  try {
    const { amount, source, date, description, isRecurring, recurrenceFrequency } = req.body;

    if (!amount || !source) {
      return res.status(400).json({ message: 'Amount and Source are required' });
    }

    const incomeDate = date ? new Date(date).toISOString() : new Date().toISOString();
    const recurring = Boolean(isRecurring);
    const frequency = recurring ? (recurrenceFrequency || 'monthly') : 'none';

    let income = await db.Income.create({
      user: req.user.id,
      amount: parseFloat(amount),
      source,
      date: incomeDate,
      description: description || '',
      isRecurring: recurring,
      recurrenceFrequency: frequency
    });

    const template = await syncRecurringTemplateForTransaction({
      userId: req.user.id,
      type: 'income',
      amount: income.amount,
      category: income.source,
      description: income.description,
      date: income.date,
      isRecurring: recurring,
      frequency,
      existingTemplateId: null
    });

    if (template) {
      income = await db.Income.findByIdAndUpdate(
        income._id,
        { recurringTemplateId: template._id },
        { new: true }
      );
    }

    res.status(201).json(income);
  } catch (err) {
    console.error('Create income error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get All Incomes
exports.getIncomes = async (req, res) => {
  try {
    const { source, startDate, endDate, search, sortBy, limit } = req.query;
    
    const query = { user: req.user.id };

    if (source) {
      query.source = source;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) {
        query.date.$gte = new Date(startDate).toISOString();
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.date.$lte = end.toISOString();
      }
    }

    if (search) {
      query.description = { $regex: search, $options: 'i' };
    }

    let sortOptions = { date: -1 };
    if (sortBy === 'date_asc') {
      sortOptions = { date: 1 };
    } else if (sortBy === 'amount_desc') {
      sortOptions = { amount: -1 };
    } else if (sortBy === 'amount_asc') {
      sortOptions = { amount: 1 };
    }

    const finalIncomes = limit
      ? await db.Income.find(query).sort(sortOptions).limit(parseInt(limit))
      : await db.Income.find(query).sort(sortOptions);

    res.json(finalIncomes);
  } catch (err) {
    console.error('Get incomes error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update Income
exports.updateIncome = async (req, res) => {
  try {
    const { amount, source, date, description, isRecurring, recurrenceFrequency } = req.body;
    const incomeId = req.params.id;

    const income = await db.Income.findById(incomeId);
    if (!income) {
      return res.status(404).json({ message: 'Income not found' });
    }

    if (String(income.user) !== String(req.user.id)) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const recurring = isRecurring !== undefined ? Boolean(isRecurring) : income.isRecurring;
    const frequency = recurring
      ? (recurrenceFrequency && recurrenceFrequency !== 'none' ? recurrenceFrequency : income.recurrenceFrequency)
      : 'none';

    const updates = {
      amount: amount ? parseFloat(amount) : income.amount,
      source: source || income.source,
      date: date ? new Date(date).toISOString() : income.date,
      description: description !== undefined ? description : income.description,
      isRecurring: recurring,
      recurrenceFrequency: frequency
    };

    const template = await syncRecurringTemplateForTransaction({
      userId: req.user.id,
      type: 'income',
      amount: updates.amount,
      category: updates.source,
      description: updates.description,
      date: updates.date,
      isRecurring: recurring,
      frequency,
      existingTemplateId: income.recurringTemplateId
    });

    if (template) {
      updates.recurringTemplateId = template._id;
    }

    const updatedIncome = await db.Income.findByIdAndUpdate(incomeId, updates, { new: true });
    res.json(updatedIncome);
  } catch (err) {
    console.error('Update income error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete Income
exports.deleteIncome = async (req, res) => {
  try {
    const incomeId = req.params.id;

    const income = await db.Income.findById(incomeId);
    if (!income) {
      return res.status(404).json({ message: 'Income not found' });
    }

    if (String(income.user) !== String(req.user.id)) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    if (income.recurringTemplateId) {
      await db.RecurringTransaction.findByIdAndDelete(income.recurringTemplateId);
    }

    await db.Income.findByIdAndDelete(incomeId);
    res.json({ message: 'Income removed' });
  } catch (err) {
    console.error('Delete income error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
