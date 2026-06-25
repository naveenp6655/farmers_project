const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models/User');
const { authenticate, JWT_SECRET } = require('../middleware/auth');

// @route   POST api/auth/register
// @desc    Register a new user
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Please provide name, email, and password' });
  }

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already registered with this email' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Default balance based on role
    const balance = role === 'buyer' ? 20000 : 0; // Buyers get some starting cash, farmers start with 0

    // Create user
    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || 'buyer',
      balance
    });

    // Create JWT token
    const token = jwt.sign(
      { id: newUser._id || newUser.id, name: newUser.name, email: newUser.email, role: newUser.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser._id || newUser.id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        balance: newUser.balance
      }
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// @route   POST api/auth/login
// @desc    Authenticate user and get token
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Please enter both email and password' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create JWT
    const token = jwt.sign(
      { id: user._id || user.id, name: user.name, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Server error during login' });
  }
});

// @route   POST api/auth/forgot-password
// @desc    Reset password (simulated/admin helper reset)
router.post('/forgot-password', async (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword) {
    return res.status(400).json({ message: 'Please provide email and new password' });
  }

  try {
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: 'No account found with this email' });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    await User.findByIdAndUpdate(user._id || user.id, { password: hashedPassword });

    res.json({ message: 'Password reset successful. Please log in with your new password.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ message: 'Server error during password reset' });
  }
});

// @route   GET api/auth/profile
// @desc    Get current user profile
router.get('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json({
      id: user._id || user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      balance: user.balance,
      mobile: user.mobile || '',
      farmName: user.farmName || '',
      addressStreet: user.addressStreet || '',
      addressCity: user.addressCity || '',
      addressDistrict: user.addressDistrict || '',
      addressState: user.addressState || '',
      addressPincode: user.addressPincode || ''
    });
  } catch (err) {
    console.error('Profile error:', err);
    res.status(500).json({ message: 'Server error retrieving profile' });
  }
});

// @route   PATCH api/auth/profile
// @desc    Update user profile details (address and contact fields)
router.patch('/profile', authenticate, async (req, res) => {
  const { mobile, farmName, addressStreet, addressCity, addressDistrict, addressState, addressPincode } = req.body;
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    const updates = {};
    if (mobile !== undefined) updates.mobile = mobile;
    if (farmName !== undefined) updates.farmName = farmName;
    if (addressStreet !== undefined) updates.addressStreet = addressStreet;
    if (addressCity !== undefined) updates.addressCity = addressCity;
    if (addressDistrict !== undefined) updates.addressDistrict = addressDistrict;
    if (addressState !== undefined) updates.addressState = addressState;
    if (addressPincode !== undefined) updates.addressPincode = addressPincode;
    
    await User.findByIdAndUpdate(user._id || user.id, updates);
    
    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id || user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        balance: user.balance,
        ...updates
      }
    });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ message: 'Server error updating profile' });
  }
});

// @route   POST api/auth/add-balance
// @desc    Add simulated currency to buyer account
router.post('/add-balance', authenticate, async (req, res) => {
  const { amount } = req.body;
  if (!amount || amount <= 0) {
    return res.status(400).json({ message: 'Please provide a valid amount' });
  }

  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const updatedBalance = (user.balance || 0) + Number(amount);
    const updatedUser = await User.findByIdAndUpdate(user._id || user.id, { balance: updatedBalance });

    res.json({
      message: 'Simulated wallet loaded successfully',
      balance: updatedBalance
    });
  } catch (err) {
    console.error('Add balance error:', err);
    res.status(500).json({ message: 'Server error updating balance' });
  }
});

// @route   GET api/auth/users (Admin only)
// @desc    Get all users
router.get('/users', authenticate, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ message: 'Access denied: Admin only' });
  }
  try {
    const users = await User.find({});
    // Remove passwords from response
    const sanitizedUsers = users.map(u => ({
      id: u._id || u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      balance: u.balance,
      createdAt: u.createdAt
    }));
    res.json(sanitizedUsers);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching users' });
  }
});

module.exports = router;
