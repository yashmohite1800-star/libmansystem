import React, { useState, useEffect } from 'react';
import { authAPI } from '../utils/api';

const BorrowedBooks = () => {
  const [borrowedBooks, setBorrowedBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [returning, setReturning] = useState(null);

  useEffect(() => {
    fetchBorrowedBooks();
  }, []);

  const fetchBorrowedBooks = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await authAPI.getBorrowedBooks();
      setBorrowedBooks(response.data.data);
    } catch (error) {
      setError('Failed to fetch borrowed books');
      console.error('Error fetching borrowed books:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReturnBook = async (bookId) => {
    try {
      setReturning(bookId);
      const response = await authAPI.returnBook(bookId);
      
      // Update the local state
      setBorrowedBooks(prev => 
        prev.map(book => 
          book.bookId._id === bookId 
            ? { 
                ...book, 
                returned: true, 
                returnDate: new Date(response.data.data.returnDate),
                fine: response.data.data.fine
              }
            : book
        )
      );

      alert(`Book returned successfully! ${response.data.data.fine > 0 ? `Fine: ₹${response.data.data.fine}` : 'No fine'}`);
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to return book');
    } finally {
      setReturning(null);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getDaysOverdue = (dueDate) => {
    const now = new Date();
    const due = new Date(dueDate);
    const diffTime = now - due;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays > 0 ? diffDays : 0;
  };

  const getStatusBadge = (book) => {
    if (book.returned) {
      return <span className="badge bg-success">Returned</span>;
    }
    
    const daysOverdue = getDaysOverdue(book.dueDate);
    if (daysOverdue > 0) {
      return <span className="badge bg-danger">Overdue ({daysOverdue} days)</span>;
    }
    
    return <span className="badge bg-primary">Active</span>;
  };

  const getTotalFine = () => {
    return borrowedBooks
      .filter(book => !book.returned && book.fine > 0)
      .reduce((total, book) => total + book.fine, 0);
  };

  const activeBooks = borrowedBooks.filter(book => !book.returned);
  const returnedBooks = borrowedBooks.filter(book => book.returned);
  const totalFine = getTotalFine();

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="row">
        <div className="col-12">
          <h1 className="mb-4">📖 My Borrowed Books</h1>

          {/* Summary Cards */}
          <div className="row mb-4">
            <div className="col-md-4">
              <div className="card text-center">
                <div className="card-body">
                  <h5 className="card-title text-primary">{activeBooks.length}</h5>
                  <p className="card-text">Currently Borrowed</p>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card text-center">
                <div className="card-body">
                  <h5 className="card-title text-success">{returnedBooks.length}</h5>
                  <p className="card-text">Returned</p>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card text-center">
                <div className="card-body">
                  <h5 className={`card-title ${totalFine > 0 ? 'text-danger' : 'text-success'}`}>
                    ₹{totalFine}
                  </h5>
                  <p className="card-text">Total Fine</p>
                </div>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {/* Active Books */}
          {activeBooks.length > 0 && (
            <div className="mb-5">
              <h3 className="mb-3">Currently Borrowed</h3>
              <div className="row">
                {activeBooks.map(book => (
                  <div key={book._id} className="col-md-6 col-lg-4 mb-4">
                    <div className={`card h-100 ${book.isOverdue ? 'overdue' : ''}`}>
                      <div className="card-body">
                        <h5 className="card-title">{book.bookId.title}</h5>
                        <p className="card-text">
                          <strong>Author:</strong> {book.bookId.author}
                        </p>
                        <p className="card-text">
                          <strong>Category:</strong> {book.bookId.category || book.bookId.genre}
                        </p>
                        <p className="card-text">
                          <strong>Issued:</strong> {formatDate(book.issueDate)}
                        </p>
                        <p className="card-text">
                          <strong>Due Date:</strong> {formatDate(book.dueDate)}
                        </p>
                        {book.isOverdue && (
                          <p className="card-text">
                            <strong className="fine-amount">
                              Fine: ₹{book.fine} ({getDaysOverdue(book.dueDate)} days overdue)
                            </strong>
                          </p>
                        )}
                        <div className="mb-3">
                          {getStatusBadge(book)}
                        </div>
                        <button
                          className="btn btn-return w-100"
                          onClick={() => handleReturnBook(book.bookId._id)}
                          disabled={returning === book.bookId._id}
                        >
                          {returning === book.bookId._id ? (
                            <>
                              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                              Returning...
                            </>
                          ) : (
                            'Return Book'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Returned Books */}
          {returnedBooks.length > 0 && (
            <div className="mb-5">
              <h3 className="mb-3">Returned Books</h3>
              <div className="row">
                {returnedBooks.map(book => (
                  <div key={book._id} className="col-md-6 col-lg-4 mb-4">
                    <div className="card h-100">
                      <div className="card-body">
                        <h5 className="card-title">{book.bookId.title}</h5>
                        <p className="card-text">
                          <strong>Author:</strong> {book.bookId.author}
                        </p>
                        <p className="card-text">
                          <strong>Category:</strong> {book.bookId.category || book.bookId.genre}
                        </p>
                        <p className="card-text">
                          <strong>Issued:</strong> {formatDate(book.issueDate)}
                        </p>
                        <p className="card-text">
                          <strong>Due Date:</strong> {formatDate(book.dueDate)}
                        </p>
                        <p className="card-text">
                          <strong>Returned:</strong> {formatDate(book.returnDate)}
                        </p>
                        {book.fine > 0 && (
                          <p className="card-text">
                            <strong className="fine-amount">
                              Fine Paid: ₹{book.fine}
                            </strong>
                          </p>
                        )}
                        <div className="mb-3">
                          {getStatusBadge(book)}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* No Books Message */}
          {borrowedBooks.length === 0 && (
            <div className="text-center py-5">
              <h3>No borrowed books</h3>
              <p className="text-muted">
                You haven't borrowed any books yet. 
                <a href="/books" className="text-decoration-none"> Browse our collection</a> to get started!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BorrowedBooks;
