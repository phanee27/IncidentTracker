const User = require('../models/User');
const { generateToken, clearToken } = require('../utils/generateToken');

// POST /api/auth/register  (public)
// Every new account is a reporter. The request body's `role` is never read.
const register = async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email });
  if (existing) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const user = await User.create({ name, email, password, role: 'reporter' });

  generateToken(res, user._id);
  res.status(201).json({ message: 'Registration successful', user });
};

// POST /api/auth/login  (public)
const login = async (req, res) => {
  const { email, password } = req.body;

  // password has select:false on the schema, so ask for it explicitly
  const user = await User.findOne({ email }).select('+password');

  // Same message for unknown email and wrong password, so attackers
  // cannot discover which emails are registered.
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  generateToken(res, user._id);
  res.json({ message: 'Login successful', user });
};

// POST /api/auth/logout
const logout = (req, res) => {
  clearToken(res);
  res.json({ message: 'Logged out successfully' });
};

// GET /api/auth/me  (protected)
const getMe = (req, res) => {
  res.json({ user: req.user });
};

module.exports = { register, login, logout, getMe };
