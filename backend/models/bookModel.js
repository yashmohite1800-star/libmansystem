const mongoose = require('mongoose');

const bookSchema = mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Please add a title'],
    trim: true
  },
  author: {
    type: String,
    required: [true, 'Please add an author'],
    trim: true
  },
  category: {
    type: String,
    required: [true, 'Please add a category'],
    trim: true
  },
  isbn: {
    type: String,
    unique: true,
    sparse: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  totalCopies: {
    type: Number,
    required: [true, 'Please add total copies'],
    min: 1
  },
  availableCopies: {
    type: Number,
    required: [true, 'Please add available copies'],
    min: 0
  },
  publishedYear: {
    type: Number
  },
  publisher: {
    type: String,
    trim: true
  },
  coverImage: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Ensure availableCopies doesn't exceed totalCopies
bookSchema.pre('save', function(next) {
  if (this.availableCopies > this.totalCopies) {
    this.availableCopies = this.totalCopies;
  }
  next();
});

// Virtual for borrowed copies
bookSchema.virtual('borrowedCopies').get(function() {
  return this.totalCopies - this.availableCopies;
});

module.exports = mongoose.model('Book', bookSchema);
