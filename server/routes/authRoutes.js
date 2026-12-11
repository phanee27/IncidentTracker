const express = require('express');
const { body } = require('express-validator');
const { register, login, logout, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

const registerRules = [
  body('name')
    .isString().withMessage('Name is required')
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2 and 50 characters'),
  body('email')
    .isString().withMessage('Email is required')
    .trim()
    .isEmail().withMessage('Please provide a valid email')
    .toLowerCase(),
  body('password')
    .isString().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    // bcrypt only uses the first 72 bytes of a password, so reject longer ones.
    .isByteLength({ max: 72 }).withMessage('Password cannot be longer than 72 characters'),
  body('confirmPassword')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match'),
];

const loginRules = [
  body('email')
    .isString().withMessage('Email is required')
    .trim()
    .isEmail().withMessage('Please provide a valid email')
    .toLowerCase(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.post('/logout', logout);
router.get('/me', protect, getMe);

module.exports = router;
