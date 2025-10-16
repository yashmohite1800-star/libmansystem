const { validationResult } = require('express-validator');
const Book = require('../models/bookModel');
const User = require('../models/userModel');

// @desc    Get all books
// @route   GET /api/books
// @access  Public
const getBooks = async (req, res) => {
  try {
    const { category, search, page = 1, limit = 10 } = req.query;
    
    // Build filter object
    const filter = {};
    const orConditions = [];
    
    if (category && category !== 'all') {
      // Support both category and genre fields for backward compatibility
      orConditions.push(
        { category: category },
        { genre: category }
      );
    }
    
    if (search) {
      orConditions.push(
        { title: { $regex: search, $options: 'i' } },
        { author: { $regex: search, $options: 'i' } }
      );
    }
    
    if (orConditions.length > 0) {
      filter.$or = orConditions;
    }

    const books = await Book.find(filter)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Book.countDocuments(filter);

    res.json({
      success: true,
      data: books,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalBooks: total
      }
    });
  } catch (error) {
    console.error('Get books error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get single book
// @route   GET /api/books/:id
// @access  Public
const getBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    res.json({
      success: true,
      data: book
    });
  } catch (error) {
    console.error('Get book error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Create new book
// @route   POST /api/books
// @access  Private/Admin
const createBook = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const book = await Book.create(req.body);

    res.status(201).json({
      success: true,
      data: book
    });
  } catch (error) {
    console.error('Create book error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Update book
// @route   PUT /api/books/:id
// @access  Private/Admin
const updateBook = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const book = await Book.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    res.json({
      success: true,
      data: book
    });
  } catch (error) {
    console.error('Update book error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Delete book
// @route   DELETE /api/books/:id
// @access  Private/Admin
const deleteBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id);

    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    // Check if book has borrowed copies (only for new schema)
    if (book.availableCopies !== undefined && book.totalCopies !== undefined) {
      if (book.availableCopies < book.totalCopies) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete book with borrowed copies'
        });
      }
    } else if (book.available === false) {
      // For old schema, check if book is currently borrowed
      return res.status(400).json({
        success: false,
        message: 'Cannot delete book that is currently borrowed'
      });
    }

    await book.deleteOne();

    res.json({
      success: true,
      message: 'Book deleted successfully'
    });
  } catch (error) {
    console.error('Delete book error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Borrow a book
// @route   PUT /api/books/borrow/:id
// @access  Private
const borrowBook = async (req, res) => {
  try {
    const bookId = req.params.id;
    const userId = req.user._id;

    // Check if book exists and has available copies
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).json({
        success: false,
        message: 'Book not found'
      });
    }

    // Check availability based on schema
    const isAvailable = book.availableCopies !== undefined 
      ? book.availableCopies > 0 
      : book.available === true;
    
    if (!isAvailable) {
      return res.status(400).json({
        success: false,
        message: 'No copies available for borrowing'
      });
    }

    // Check if user already borrowed this book and hasn't returned it
    const user = await User.findById(userId);
    const alreadyBorrowed = user.borrowedBooks.some(
      borrowedBook => borrowedBook.bookId.toString() === bookId && !borrowedBook.returned
    );

    if (alreadyBorrowed) {
      return res.status(400).json({
        success: false,
        message: 'You have already borrowed this book'
      });
    }

    // Calculate due date (7 days from now)
    const issueDate = new Date();
    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + 7);

    // Add to user's borrowed books
    user.borrowedBooks.push({
      bookId: bookId,
      issueDate: issueDate,
      dueDate: dueDate,
      returned: false
    });

    // Update availability based on schema
    if (book.availableCopies !== undefined) {
      book.availableCopies -= 1;
    } else {
      book.available = false;
    }

    await user.save();
    await book.save();

    res.json({
      success: true,
      message: 'Book borrowed successfully',
      data: {
        dueDate: dueDate,
        issueDate: issueDate
      }
    });
  } catch (error) {
    console.error('Borrow book error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get book categories
// @route   GET /api/books/categories
// @access  Public
const getCategories = async (req, res) => {
  try {
    // Get categories from both category and genre fields
    const categories = await Book.distinct('category');
    const genres = await Book.distinct('genre');
    
    // Combine and deduplicate
    const allCategories = [...new Set([...categories, ...genres])].filter(Boolean);
    
    res.json({
      success: true,
      data: allCategories
    });
  } catch (error) {
    console.error('Get categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = {
  getBooks,
  getBook,
  createBook,
  updateBook,
  deleteBook,
  borrowBook,
  getCategories
};
