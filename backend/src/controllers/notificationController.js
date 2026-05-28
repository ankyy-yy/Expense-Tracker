const db = require('../config/db');

// Get notifications
exports.getNotifications = async (req, res) => {
  try {
    const sorted = await db.Notification.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(sorted);
  } catch (err) {
    console.error('Get notifications error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Mark as read
exports.markAsRead = async (req, res) => {
  try {
    const notificationId = req.params.id;
    const notification = await db.Notification.findById(notificationId);
    
    if (!notification) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    if (String(notification.user) !== String(req.user.id)) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    const updated = await db.Notification.findByIdAndUpdate(
      notificationId,
      { isRead: true },
      { new: true }
    );

    res.json(updated);
  } catch (err) {
    console.error('Mark read error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Clear all notifications
exports.clearAll = async (req, res) => {
  try {
    await db.Notification.deleteMany({ user: req.user.id });
    res.json({ message: 'All notifications cleared' });
  } catch (err) {
    console.error('Clear notifications error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
