const express = require('express');
const { body } = require('express-validator');
const { protect, admin } = require('../middleware/authMiddleware');
const {
  registerUser,
  loginUser,
  getUserProfile,
  getBorrowedBooks,
  returnBook,
  getUsers,
  updateUserRole,
  deleteUser,
  getUserBorrowedAdmin
} = require('../controllers/userController');

const router = express.Router();

// Validation rules
const registerValidation = [
  body('name')
    .trim()
    .isLength({ min: 2 })
    .withMessage('Name must be at least 2 characters long'),
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

// @route   POST /api/users/register
// @desc    Register user
// @access  Public
router.post('/register', registerValidation, registerUser);

// @route   POST /api/users/login
// @desc    Authenticate user & get token
// @access  Public
router.post('/login', loginValidation, loginUser);

// @route   GET /api/users/profile
// @desc    Get user profile
// @access  Private
router.get('/profile', protect, getUserProfile);

// @route   GET /api/users/borrowed
// @desc    Get user's borrowed books
// @access  Private
router.get('/borrowed', protect, getBorrowedBooks);

// @route   PUT /api/users/return/:bookId
// @desc    Return a borrowed book
// @access  Private
router.put('/return/:bookId', protect, returnBook);

// Admin routes
// @route   GET /api/users
// @desc    List all users
// @access  Private/Admin
router.get('/', protect, admin, getUsers);

// @route   PUT /api/users/:id/role
// @desc    Update user role
// @access  Private/Admin
router.put('/:id/role', protect, admin, updateUserRole);

// @route   DELETE /api/users/:id
// @desc    Delete user
// @access  Private/Admin
router.delete('/:id', protect, admin, deleteUser);

// @route   GET /api/users/:id/borrowed
// @desc    Get a user's borrowed books (admin view)
// @access  Private/Admin
router.get('/:id/borrowed', protect, admin, getUserBorrowedAdmin);

module.exports = router;
