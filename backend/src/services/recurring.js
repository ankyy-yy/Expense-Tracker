const db = require('../config/db');

let schedulerStarted = false;
let isProcessing = false;

// Calculate next due date based on frequency
const calculateNextDate = (currentDate, frequency) => {
  const date = new Date(currentDate);
  if (frequency === 'daily') {
    date.setDate(date.getDate() + 1);
  } else if (frequency === 'weekly') {
    date.setDate(date.getDate() + 7);
  } else if (frequency === 'monthly') {
    date.setMonth(date.getMonth() + 1);
  }
  return date;
};

const VALID_FREQUENCIES = ['daily', 'weekly', 'monthly'];

// Create or update a recurring template when an expense/income is marked recurring
const syncRecurringTemplateForTransaction = async ({
  userId,
  type,
  amount,
  category,
  description,
  date,
  isRecurring,
  frequency,
  existingTemplateId
}) => {
  const shouldSync = isRecurring && VALID_FREQUENCIES.includes(frequency);

  if (!shouldSync) {
    if (existingTemplateId) {
      await db.RecurringTransaction.findByIdAndUpdate(existingTemplateId, { isActive: false });
    }
    return null;
  }

  const start = new Date(date);
  const templateData = {
    user: userId,
    type,
    amount: parseFloat(amount),
    category,
    description: description || '',
    frequency,
    startDate: start.toISOString(),
    nextDueDate: calculateNextDate(start, frequency).toISOString(),
    isActive: true
  };

  if (existingTemplateId) {
    return db.RecurringTransaction.findByIdAndUpdate(
      existingTemplateId,
      templateData,
      { new: true }
    );
  }

  return db.RecurringTransaction.create(templateData);
};

// Process all due recurring transactions
const processRecurringTransactions = async () => {
  if (isProcessing) return;
  isProcessing = true;

  try {
    const now = new Date();
    
    // Find active templates where nextDueDate is due
    const templates = await db.RecurringTransaction.find({
      isActive: true,
      nextDueDate: { $lte: now.toISOString() }
    });

    if (templates.length === 0) {
      return;
    }

    console.log(`Processing ${templates.length} due recurring transaction template(s)...`);

    for (const template of templates) {
      let currentDueDate = new Date(template.nextDueDate);
      
      // Process all occurrences up to 'now' (in case server was offline)
      while (currentDueDate <= now) {
        // 1. Create the transaction (expense or income)
        if (template.type === 'expense') {
          await db.Expense.create({
            user: template.user,
            amount: template.amount,
            category: template.category,
            date: currentDueDate.toISOString(),
            description: `[Recurring] ${template.description || ''}`,
            isRecurring: true,
            recurrenceFrequency: template.frequency
          });
        } else {
          await db.Income.create({
            user: template.user,
            amount: template.amount,
            source: template.category,
            date: currentDueDate.toISOString(),
            description: `[Recurring] ${template.description || ''}`,
            isRecurring: true,
            recurrenceFrequency: template.frequency
          });
        }

        // 2. Log a notification for the user
        await db.Notification.create({
          user: template.user,
          type: 'reminder',
          message: `Processed recurring ${template.type}: ${template.amount} for "${template.category}".`
        });

        // 3. Move to next cycle
        template.lastProcessedDate = currentDueDate.toISOString();
        currentDueDate = calculateNextDate(currentDueDate, template.frequency);
      }

      // 4. Update the template with next due date
      await db.RecurringTransaction.findByIdAndUpdate(template._id, {
        lastProcessedDate: template.lastProcessedDate,
        nextDueDate: currentDueDate.toISOString()
      });
    }

    console.log('✅ Finished processing recurring transactions.');
  } catch (err) {
    console.error('❌ Error processing recurring transactions:', err);
  } finally {
    isProcessing = false;
  }
};

// Initialize Scheduler
const initRecurringScheduler = () => {
  if (schedulerStarted) return;
  schedulerStarted = true;

  // Run on startup
  processRecurringTransactions();

  // Run every 6 hours (6 * 60 * 60 * 1000 ms)
  setInterval(processRecurringTransactions, 6 * 60 * 60 * 1000);
};

module.exports = {
  initRecurringScheduler,
  processRecurringTransactions,
  calculateNextDate,
  syncRecurringTemplateForTransaction
};
