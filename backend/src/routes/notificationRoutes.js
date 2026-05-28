const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/', notificationController.getNotifications);
router.put('/:id', notificationController.markAsRead);
router.delete('/', notificationController.clearAll);

module.exports = router;
