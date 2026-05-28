const express = require('express');
const router = express.Router();
const incomeController = require('../controllers/incomeController');
const auth = require('../middleware/auth');

router.use(auth); // Protect all routes

router.post('/', incomeController.createIncome);
router.get('/', incomeController.getIncomes);
router.put('/:id', incomeController.updateIncome);
router.delete('/:id', incomeController.deleteIncome);

module.exports = router;
