const express = require('express');
const { body } = require('express-validator');
const { protect, admin } = require('../middleware/authMiddleware');
const {
  getBooks,
  getBook,
  createBook,
  updateBook,
  deleteBook,
  borrowBook,
  getCategories
} = require('../controllers/bookController');

const router = express.Router();

// Validation rules for book creation/update
const bookValidation = [
  body('title')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Title is required'),
  body('author')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Author is required'),
  body('category')
    .trim()
    .isLength({ min: 1 })
    .withMessage('Category is required'),
  body('totalCopies')
    .isInt({ min: 1 })
    .withMessage('Total copies must be a positive integer'),
  body('availableCopies')
    .isInt({ min: 0 })
    .withMessage('Available copies must be a non-negative integer')
];

// @route   GET /api/books
// @desc    Get all books
// @access  Public
router.get('/', getBooks);

// @route   GET /api/books/categories
// @desc    Get all book categories
// @access  Public
router.get('/categories', getCategories);

// @route   GET /api/books/:id
// @desc    Get single book
// @access  Public
router.get('/:id', getBook);

// @route   POST /api/books
// @desc    Create new book
// @access  Private/Admin
router.post('/', protect, admin, bookValidation, createBook);

// @route   PUT /api/books/:id
// @desc    Update book
// @access  Private/Admin
router.put('/:id', protect, admin, bookValidation, updateBook);

// @route   DELETE /api/books/:id
// @desc    Delete book
// @access  Private/Admin
router.delete('/:id', protect, admin, deleteBook);

// @route   PUT /api/books/borrow/:id
// @desc    Borrow a book
// @access  Private
router.put('/borrow/:id', protect, borrowBook);

module.exports = router;
