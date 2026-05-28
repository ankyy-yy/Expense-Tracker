const express = require('express');
const router = express.Router();
const budgetController = require('../controllers/budgetController');
const auth = require('../middleware/auth');

router.use(auth);

// Create new budget (error if duplicate)
router.post('/', budgetController.createBudget);
// Upsert budget (used for "Adjust Budget Limit")
router.put('/', budgetController.upsertBudget);
router.get('/', budgetController.getBudgets);
router.delete('/:id', budgetController.deleteBudget);

module.exports = router;
