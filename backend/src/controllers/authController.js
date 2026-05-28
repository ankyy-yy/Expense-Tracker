const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const normalizeCurrency = (value) => {
  const raw = String(value ?? '').trim();
  const symbol = raw.match(/[₹$€£¥]/)?.[0];
  return symbol || '$';
};

// Register User
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Please enter all fields' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    // Check if user exists
    const userExists = await db.User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const user = await db.User.create({
      name,
      email,
      password: hashedPassword,
      categories: ['Food', 'Travel', 'Shopping', 'Bills', 'Health'],
      incomeSources: ['Salary', 'Freelance', 'Investments', 'Gifts'],
      currency: '$'
    });

    // Create JWT token
    const token = jwt.sign(
      { id: user._id.toString() },
      process.env.JWT_SECRET || 'supersecretjwtkey123!@#',
      { expiresIn: '30d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        categories: user.categories,
        incomeSources: user.incomeSources,
        currency: user.currency
      }
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Login User
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Please enter all fields' });
    }

    // Find user
    const user = await db.User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create JWT token
    const token = jwt.sign(
      { id: user._id.toString() },
      process.env.JWT_SECRET || 'supersecretjwtkey123!@#',
      { expiresIn: '30d' }
    );

    res.json({
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        categories: user.categories,
        incomeSources: user.incomeSources,
        currency: user.currency ?? '$'
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Get User Profile
exports.getMe = async (req, res) => {
  try {
    const user = await db.User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      categories: user.categories,
      incomeSources: user.incomeSources,
      currency: user.currency ?? '$'
    });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};

// Update User Profile (e.g. name, currency, custom categories)
exports.updateProfile = async (req, res) => {
  try {
    const { name, currency, categories, incomeSources } = req.body;
    const updates = {};
    const MAX_SUGGESTIONS = 6;

    if (name !== undefined && name !== null && String(name).trim()) {
      updates.name = String(name).trim();
    }
    if (currency !== undefined && currency !== null && String(currency).trim()) {
      updates.currency = normalizeCurrency(currency);
    }
    if (Array.isArray(categories) && categories.length > 0) {
      updates.categories = categories
        .map((cat) => String(cat).trim())
        .filter(Boolean)
        .slice(0, MAX_SUGGESTIONS);
    }
    if (Array.isArray(incomeSources) && incomeSources.length > 0) {
      updates.incomeSources = incomeSources
        .map((src) => String(src).trim())
        .filter(Boolean)
        .slice(0, MAX_SUGGESTIONS);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'No valid profile fields to update' });
    }

    const updatedUser = await db.User.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true }
    );

    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      id: updatedUser._id.toString(),
      name: updatedUser.name,
      email: updatedUser.email,
      categories: updatedUser.categories,
      incomeSources: updatedUser.incomeSources,
      currency: updatedUser.currency ?? '$'
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Server error' });
  }
};
