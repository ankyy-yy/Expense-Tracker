const db = require('../config/db');

// Create Recurring Template
exports.createRecurring = async (req, res) => {
  try {
    const { type, amount, category, description, frequency, startDate } = req.body;

    if (!type || !amount || !category || !frequency) {
      return res.status(400).json({ message: 'Type, Amount, Category, and Frequency are required' });
    }

    const start = startDate ? new Date(startDate) : new Date();

    const template = await db.RecurringTransaction.create({
      user: req.user.id,
      type,
      amount: parseFloat(amount),
      category,
      description: description || '',
      frequency,
      startDate: start.toISOString(),
      nextDueDate: start.toISOString(), // Process immediately if due
      isActive: true
    });

    res.status(201).json(template);
  } catch (err) {
    console.error('Create recurring template error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get All Recurring Templates
exports.getRecurring = async (req, res) => {
  try {
    const templates = await db.RecurringTransaction.find({ user: req.user.id });
    res.json(templates);
  } catch (err) {
    console.error('Get recurring templates error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Toggle Active State
exports.toggleRecurringActive = async (req, res) => {
  try {
    const templateId = req.params.id;
    const template = await db.RecurringTransaction.findById(templateId);

    if (!template) {
      return res.status(404).json({ message: 'Recurring schedule not found' });
    }

    if (String(template.user) !== String(req.user.id)) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const updated = await db.RecurringTransaction.findByIdAndUpdate(
      templateId,
      { isActive: !template.isActive },
      { new: true }
    );

    res.json(updated);
  } catch (err) {
    console.error('Toggle active error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Delete Recurring Template
exports.deleteRecurring = async (req, res) => {
  try {
    const templateId = req.params.id;
    const template = await db.RecurringTransaction.findById(templateId);

    if (!template) {
      return res.status(404).json({ message: 'Recurring schedule not found' });
    }

    if (String(template.user) !== String(req.user.id)) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    await db.RecurringTransaction.findByIdAndDelete(templateId);
    res.json({ message: 'Recurring schedule deleted' });
  } catch (err) {
    console.error('Delete recurring error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
