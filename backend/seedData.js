const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/userModel');
const Book = require('./models/bookModel');
require('dotenv').config();

const seedData = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/library_management');
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Book.deleteMany({});
    console.log('Cleared existing data');

    // Create admin user
    const adminUser = new User({
      name: 'Admin User',
      email: 'admin@library.com',
      password: 'admin123',
      role: 'admin'
    });
    await adminUser.save();
    console.log('Created admin user');

    // Create regular user
    const regularUser = new User({
      name: 'John Doe',
      email: 'john@example.com',
      password: 'user123',
      role: 'user'
    });
    await regularUser.save();
    console.log('Created regular user');

    // Create sample books
    const sampleBooks = [
      {
        title: 'The Great Gatsby',
        author: 'F. Scott Fitzgerald',
        category: 'Fiction',
        isbn: '9780743273565',
        description: 'A classic American novel set in the Jazz Age, following the mysterious Jay Gatsby and his obsession with the beautiful Daisy Buchanan.',
        totalCopies: 5,
        availableCopies: 5,
        publishedYear: 1925,
        publisher: 'Scribner',
        coverImage: 'https://covers.openlibrary.org/b/id/8226451-L.jpg'
      },
      {
        title: 'To Kill a Mockingbird',
        author: 'Harper Lee',
        category: 'Fiction',
        isbn: '9780061120084',
        description: 'A gripping tale of racial injustice and childhood innocence in the American South.',
        totalCopies: 3,
        availableCopies: 3,
        publishedYear: 1960,
        publisher: 'J.B. Lippincott & Co.',
        coverImage: 'https://covers.openlibrary.org/b/id/8231456-L.jpg'
      },
      {
        title: '1984',
        author: 'George Orwell',
        category: 'Dystopian Fiction',
        isbn: '9780451524935',
        description: 'A dystopian social science fiction novel about totalitarian control and surveillance.',
        totalCopies: 4,
        availableCopies: 4,
        publishedYear: 1949,
        publisher: 'Secker & Warburg',
        coverImage: 'https://covers.openlibrary.org/b/id/7222246-L.jpg'
      },
      {
        title: 'Pride and Prejudice',
        author: 'Jane Austen',
        category: 'Romance',
        isbn: '9780141439518',
        description: 'A romantic novel of manners written by Jane Austen, following the character development of Elizabeth Bennet.',
        totalCopies: 6,
        availableCopies: 6,
        publishedYear: 1813,
        publisher: 'T. Egerton, Whitehall',
        coverImage: 'https://covers.openlibrary.org/b/id/8231457-L.jpg'
      },
      {
        title: 'The Catcher in the Rye',
        author: 'J.D. Salinger',
        category: 'Fiction',
        isbn: '9780316769174',
        description: 'A coming-of-age story about teenage rebellion and alienation in post-World War II America.',
        totalCopies: 3,
        availableCopies: 3,
        publishedYear: 1951,
        publisher: 'Little, Brown and Company',
        coverImage: 'https://covers.openlibrary.org/b/id/8231458-L.jpg'
      },
      {
        title: 'Harry Potter and the Philosopher\'s Stone',
        author: 'J.K. Rowling',
        category: 'Fantasy',
        isbn: '9780747532699',
        description: 'The first book in the Harry Potter series, following a young wizard\'s journey at Hogwarts School of Witchcraft and Wizardry.',
        totalCopies: 8,
        availableCopies: 8,
        publishedYear: 1997,
        publisher: 'Bloomsbury',
        coverImage: 'https://covers.openlibrary.org/b/id/8231459-L.jpg'
      },
      {
        title: 'The Lord of the Rings',
        author: 'J.R.R. Tolkien',
        category: 'Fantasy',
        isbn: '9780544003415',
        description: 'An epic high-fantasy novel about the quest to destroy the One Ring and defeat the Dark Lord Sauron.',
        totalCopies: 4,
        availableCopies: 4,
        publishedYear: 1954,
        publisher: 'Allen & Unwin',
        coverImage: 'https://covers.openlibrary.org/b/id/8231460-L.jpg'
      },
      {
        title: 'The Hobbit',
        author: 'J.R.R. Tolkien',
        category: 'Fantasy',
        isbn: '9780547928227',
        description: 'A fantasy novel about the adventures of Bilbo Baggins, a hobbit who goes on an unexpected journey.',
        totalCopies: 5,
        availableCopies: 5,
        publishedYear: 1937,
        publisher: 'Allen & Unwin',
        coverImage: 'https://covers.openlibrary.org/b/id/8231461-L.jpg'
      },
      {
        title: 'A Brief History of Time',
        author: 'Stephen Hawking',
        category: 'Science',
        isbn: '9780553380163',
        description: 'A popular science book about cosmology, quantum mechanics, and the nature of time.',
        totalCopies: 2,
        availableCopies: 2,
        publishedYear: 1988,
        publisher: 'Bantam Books',
        coverImage: 'https://covers.openlibrary.org/b/id/8231462-L.jpg'
      },
      {
        title: 'Sapiens: A Brief History of Humankind',
        author: 'Yuval Noah Harari',
        category: 'History',
        isbn: '9780062316097',
        description: 'An exploration of how Homo sapiens came to dominate the world through cognitive, agricultural, and scientific revolutions.',
        totalCopies: 3,
        availableCopies: 3,
        publishedYear: 2011,
        publisher: 'Harper',
        coverImage: 'https://covers.openlibrary.org/b/id/8231463-L.jpg'
      }
    ];

    for (const bookData of sampleBooks) {
      const book = new Book(bookData);
      await book.save();
    }
    console.log(`Created ${sampleBooks.length} sample books`);

    console.log('Database seeded successfully!');
    console.log('\nSample accounts created:');
    console.log('Admin: admin@library.com / admin123');
    console.log('User: john@example.com / user123');
    
  } catch (error) {
    console.error('Error seeding database:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed');
  }
};

// Run the seed function
seedData();
