import React, { useState, useEffect } from 'react';
import { booksAPI } from '../utils/api';
import BookCard from '../components/BookCard';

const Books = () => {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    page: 1,
    limit: 12
  });
  const [pagination, setPagination] = useState({});

  useEffect(() => {
    fetchBooks();
    fetchCategories();
  }, [filters]);

  const fetchBooks = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const params = {
        page: filters.page,
        limit: filters.limit,
      };
      
      if (filters.search) {
        params.search = filters.search;
      }
      
      if (filters.category !== 'all') {
        // Try both category and genre fields for backward compatibility
        params.category = filters.category;
      }

      const response = await booksAPI.getBooks(params);
      setBooks(response.data.data);
      setPagination(response.data.pagination);
    } catch (error) {
      setError('Failed to fetch books');
      console.error('Error fetching books:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await booksAPI.getCategories();
      setCategories(response.data.data);
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const handleSearchChange = (e) => {
    setFilters(prev => ({
      ...prev,
      search: e.target.value,
      page: 1
    }));
  };

  const handleCategoryChange = (e) => {
    setFilters(prev => ({
      ...prev,
      category: e.target.value,
      page: 1
    }));
  };

  const handlePageChange = (newPage) => {
    setFilters(prev => ({
      ...prev,
      page: newPage
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBorrow = (bookId) => {
    setBooks(prev => prev.map(book => {
      if (book._id === bookId) {
        if (book.availableCopies !== undefined) {
          return { ...book, availableCopies: book.availableCopies - 1 };
        } else {
          return { ...book, available: false };
        }
      }
      return book;
    }));
  };

  const renderPagination = () => {
    if (pagination.totalPages <= 1) return null;

    const pages = [];
    const totalPages = pagination.totalPages;
    const currentPage = pagination.currentPage;

    // Previous button
    pages.push(
      <li key="prev" className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
        <button
          className="page-link"
          onClick={() => handlePageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          Previous
        </button>
      </li>
    );

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= currentPage - 2 && i <= currentPage + 2)
      ) {
        pages.push(
          <li key={i} className={`page-item ${i === currentPage ? 'active' : ''}`}>
            <button
              className="page-link"
              onClick={() => handlePageChange(i)}
            >
              {i}
            </button>
          </li>
        );
      } else if (i === currentPage - 3 || i === currentPage + 3) {
        pages.push(
          <li key={`ellipsis-${i}`} className="page-item disabled">
            <span className="page-link">...</span>
          </li>
        );
      }
    }

    // Next button
    pages.push(
      <li key="next" className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
        <button
          className="page-link"
          onClick={() => handlePageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          Next
        </button>
      </li>
    );

    return (
      <nav aria-label="Books pagination">
        <ul className="pagination justify-content-center">
          {pages}
        </ul>
      </nav>
    );
  };

  if (loading && books.length === 0) {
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
          <h1 className="mb-4">📚 Library Books</h1>
          
          {/* Search and Filters */}
          <div className="search-filters">
            <div className="row">
              <div className="col-md-6 mb-3">
                <label htmlFor="search" className="form-label">Search Books</label>
                <input
                  type="text"
                  className="form-control"
                  id="search"
                  placeholder="Search by title or author..."
                  value={filters.search}
                  onChange={handleSearchChange}
                />
              </div>
              <div className="col-md-6 mb-3">
                <label htmlFor="category" className="form-label">Category</label>
                <select
                  className="form-select"
                  id="category"
                  value={filters.category}
                  onChange={handleCategoryChange}
                >
                  <option value="all">All Categories</option>
                  {categories.map(category => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          {/* Books Grid */}
          {books.length === 0 ? (
            <div className="text-center py-5">
              <h3>No books found</h3>
              <p className="text-muted">
                {filters.search || filters.category !== 'all' 
                  ? 'Try adjusting your search criteria'
                  : 'No books available in the library'
                }
              </p>
            </div>
          ) : (
            <>
              <div className="row">
                {books.map(book => (
                  <BookCard
                    key={book._id}
                    book={book}
                    onBorrow={handleBorrow}
                  />
                ))}
              </div>

              {/* Pagination */}
              {renderPagination()}

              {/* Results Info */}
              <div className="text-center mt-3 text-muted">
                Showing {books.length} of {pagination.totalBooks} books
                {pagination.totalPages > 1 && (
                  <span> (Page {pagination.currentPage} of {pagination.totalPages})</span>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Books;
