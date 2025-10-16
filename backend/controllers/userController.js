const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/userModel');
const Book = require('../models/bookModel');

// Generate JWT Token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '30d',
  });
};

// @desc    Register user
// @route   POST /api/users/register
// @access  Public
const registerUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { name, email, password } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: 'User already exists'
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password
    });

    if (user) {
      res.status(201).json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: generateToken(user._id)
        }
      });
    } else {
      res.status(400).json({
        success: false,
        message: 'Invalid user data'
      });
    }
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/users/login
// @access  Public
const loginUser = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const { email, password } = req.body;

    // Check for user
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      res.json({
        success: true,
        data: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          token: generateToken(user._id)
        }
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Invalid credentials'
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get user profile
// @route   GET /api/users/profile
// @access  Private
const getUserProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    if (user) {
      res.json({
        success: true,
        data: user
      });
    } else {
      res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Get user's borrowed books
// @route   GET /api/users/borrowed
// @access  Private
const getBorrowedBooks = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('borrowedBooks.bookId', 'title author category genre')
      .select('borrowedBooks');

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Calculate fines for overdue books
    const borrowedBooks = user.borrowedBooks.map(borrowedBook => {
      const book = borrowedBook.toObject();
      const now = new Date();
      const dueDate = new Date(book.dueDate);
      
      if (!book.returned && now > dueDate) {
        const daysOverdue = Math.ceil((now - dueDate) / (1000 * 60 * 60 * 24));
        book.fine = daysOverdue * 10; // ₹10 per day
        book.isOverdue = true;
      } else {
        book.isOverdue = false;
      }
      
      return book;
    });

    res.json({
      success: true,
      data: borrowedBooks
    });
  } catch (error) {
    console.error('Get borrowed books error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

// @desc    Return a borrowed book
// @route   PUT /api/users/return/:bookId
// @access  Private
const returnBook = async (req, res) => {
  try {
    const { bookId } = req.params;
    const userId = req.user._id;

    // Find the user and the borrowed book
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const borrowedBookIndex = user.borrowedBooks.findIndex(
      borrowedBook => borrowedBook.bookId.toString() === bookId && !borrowedBook.returned
    );

    if (borrowedBookIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Book not found in borrowed books or already returned'
      });
    }

    const borrowedBook = user.borrowedBooks[borrowedBookIndex];
    const now = new Date();
    const dueDate = new Date(borrowedBook.dueDate);

    // Calculate fine if overdue
    let fine = 0;
    if (now > dueDate) {
      const daysOverdue = Math.ceil((now - dueDate) / (1000 * 60 * 60 * 24));
      fine = daysOverdue * 10; // ₹10 per day
    }

    // Update the borrowed book record
    user.borrowedBooks[borrowedBookIndex].returned = true;
    user.borrowedBooks[borrowedBookIndex].returnDate = now;
    user.borrowedBooks[borrowedBookIndex].fine = fine;

    // Update book's availability based on schema
    const book = await Book.findById(bookId);
    if (book) {
      if (book.availableCopies !== undefined) {
        book.availableCopies += 1;
      } else {
        book.available = true;
      }
      await book.save();
    }

    await user.save();

    res.json({
      success: true,
      message: 'Book returned successfully',
      data: {
        fine: fine,
        returnDate: now
      }
    });
  } catch (error) {
    console.error('Return book error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error'
    });
  }
};

module.exports = {
  registerUser,
  loginUser,
  getUserProfile,
  getBorrowedBooks,
  returnBook,
  // Admin controllers
  // List all users (admin only)
  getUsers: async (req, res) => {
    try {
      const users = await User.find({}).select('-password');

      // Attach calculated totalDue for each user (₹10/day overdue on unreturned books)
      const now = new Date();
      const usersWithDue = users.map(u => {
        const userObj = u.toObject();
        const totalDue = (userObj.borrowedBooks || []).reduce((sum, bb) => {
          if (bb.returned) return sum;
          const dueDate = new Date(bb.dueDate);
          if (now > dueDate) {
            const daysOverdue = Math.ceil((now - dueDate) / (1000 * 60 * 60 * 24));
            return sum + daysOverdue * 10;
          }
          return sum;
        }, 0);
        userObj.totalDue = totalDue;
        return userObj;
      });

      res.json({ success: true, data: usersWithDue });
    } catch (error) {
      console.error('Get users error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  },
  // Update a user's role (admin only)
  updateUserRole: async (req, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      if (!role || !['user', 'admin'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Invalid role' });
      }

      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      user.role = role;
      await user.save();

      const sanitized = user.toObject();
      delete sanitized.password;

      res.json({ success: true, message: 'Role updated', data: sanitized });
    } catch (error) {
      console.error('Update user role error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  },
  // Delete a user (admin only)
  deleteUser: async (req, res) => {
    try {
      const { id } = req.params;
      const user = await User.findById(id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      // Prevent admin from deleting themselves by mistake
      if (req.user._id.toString() === id) {
        return res.status(400).json({ success: false, message: 'Cannot delete the currently authenticated user' });
      }

      await user.deleteOne();
      res.json({ success: true, message: 'User deleted' });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
};

// Admin: get a specific user's borrowed books with live fine calculation
module.exports.getUserBorrowedAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id)
      .populate('borrowedBooks.bookId', 'title author category genre')
      .select('borrowedBooks name email');

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const now = new Date();
    const borrowedBooks = (user.borrowedBooks || []).map(entry => {
      const book = entry.toObject();
      const dueDate = new Date(book.dueDate);
      if (!book.returned && now > dueDate) {
        const daysOverdue = Math.ceil((now - dueDate) / (1000 * 60 * 60 * 24));
        book.fine = daysOverdue * 10;
        book.isOverdue = true;
      } else {
        book.isOverdue = false;
      }
      return book;
    });

    const totalDue = borrowedBooks.reduce((sum, b) => sum + (b.returned ? 0 : (b.fine || 0)), 0);

    res.json({ success: true, data: { borrowedBooks, totalDue } });
  } catch (error) {
    console.error('Admin get user borrowed error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
};
