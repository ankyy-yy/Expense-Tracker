const express = require('express');
const router = express.Router();
const recurringController = require('../controllers/recurringController');
const auth = require('../middleware/auth');

router.use(auth);

router.post('/', recurringController.createRecurring);
router.get('/', recurringController.getRecurring);
router.put('/:id/toggle', recurringController.toggleRecurringActive);
router.delete('/:id', recurringController.deleteRecurring);

module.exports = router;
