import React from 'react';
import { booksAPI } from '../utils/api';

const BookCard = ({ book, onBorrow, onUpdate }) => {
  const handleBorrow = async () => {
    try {
      console.log('Attempting to borrow book:', book._id);
      console.log('Book data:', book);
      console.log('Token:', localStorage.getItem('token'));
      
      const response = await booksAPI.borrowBook(book._id);
      console.log('Borrow response:', response);
      
      // Check if the response is successful
      if (response.data && response.data.success) {
        onBorrow(book._id);
        // Show success message
        const dueDate = new Date(response.data.data.dueDate).toLocaleDateString();
        alert(`Book borrowed successfully! Due date: ${dueDate}`);
      } else {
        console.log('Unexpected response:', response);
        alert('Unexpected response from server');
      }
    } catch (error) {
      console.error('Borrow error:', error);
      console.error('Error response:', error.response);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to borrow book';
      alert(errorMessage);
    }
  };

  const getAvailabilityColor = () => {
    if (book.availableCopies !== undefined) {
      if (book.availableCopies === 0) return 'text-danger';
      if (book.availableCopies <= 2) return 'text-warning';
      return 'text-success';
    } else {
      return book.available ? 'text-success' : 'text-danger';
    }
  };

  const getAvailabilityText = () => {
    if (book.availableCopies !== undefined) {
      if (book.availableCopies === 0) return 'Out of Stock';
      if (book.availableCopies === 1) return '1 copy available';
      return `${book.availableCopies} copies available`;
    } else {
      return book.available ? 'Available' : 'Not Available';
    }
  };

  return (
    <div className="col-md-6 col-lg-4 mb-4">
      <div className="card book-card h-100">
        {(book.coverImage || book.image) && (
          <img
            src={book.coverImage || book.image}
            className="card-img-top book-cover"
            alt={book.title}
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        )}
        <div className="card-body d-flex flex-column">
          <h5 className="card-title">{book.title}</h5>
          <p className="card-text">
            <strong>Author:</strong> {book.author}
          </p>
          <p className="card-text">
            <strong>Category:</strong> {book.category || book.genre}
          </p>
          {book.publishedYear && (
            <p className="card-text">
              <strong>Year:</strong> {book.publishedYear}
            </p>
          )}
          <p className="card-text">
            <span className={`badge ${getAvailabilityColor()}`}>
              {getAvailabilityText()}
            </span>
          </p>
          {book.description && (
            <p className="card-text text-muted small">
              {book.description.length > 100 
                ? `${book.description.substring(0, 100)}...` 
                : book.description
              }
            </p>
          )}
          <div className="mt-auto">
            <button
              className="btn btn-borrow w-100"
              onClick={handleBorrow}
              disabled={
                (book.availableCopies !== undefined && book.availableCopies === 0) ||
                (book.availableCopies === undefined && !book.available)
              }
            >
              {
                (book.availableCopies !== undefined && book.availableCopies === 0) ||
                (book.availableCopies === undefined && !book.available)
                  ? 'Not Available' 
                  : 'Borrow Book'
              }
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookCard;
