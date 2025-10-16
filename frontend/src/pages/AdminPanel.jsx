import React, { useState, useEffect } from 'react';
import { booksAPI, adminAPI } from '../utils/api';

const AdminPanel = () => {
  const [books, setBooks] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('books');
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersError, setUsersError] = useState(null);
  const [expandedUserId, setExpandedUserId] = useState(null);
  const [borrowedByUser, setBorrowedByUser] = useState({}); // { [userId]: { borrowedBooks, totalDue } }
  const [borrowedLoading, setBorrowedLoading] = useState({}); // { [userId]: boolean }
  const [borrowedError, setBorrowedError] = useState({}); // { [userId]: string }
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    author: '',
    category: '',
    isbn: '',
    description: '',
    totalCopies: 1,
    availableCopies: 1,
    publishedYear: '',
    publisher: '',
    coverImage: ''
  });
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchBooks();
    fetchCategories();
  }, []);

  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab]);

  const fetchBooks = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await booksAPI.getBooks({ limit: 100 });
      setBooks(response.data.data);
    } catch (error) {
      setError('Failed to fetch books');
      console.error('Error fetching books:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    try {
      setUsersLoading(true);
      setUsersError(null);
      const response = await adminAPI.getUsers();
      setUsers(response.data.data);
    } catch (error) {
      setUsersError('Failed to fetch users');
    } finally {
      setUsersLoading(false);
    }
  };

  const toggleUserBorrowed = async (userId) => {
    if (expandedUserId === userId) {
      setExpandedUserId(null);
      return;
    }
    setExpandedUserId(userId);
    if (!borrowedByUser[userId]) {
      setBorrowedLoading(prev => ({ ...prev, [userId]: true }));
      setBorrowedError(prev => ({ ...prev, [userId]: null }));
      try {
        const res = await adminAPI.getUserBorrowed(userId);
        setBorrowedByUser(prev => ({ ...prev, [userId]: res.data.data }));
      } catch (e) {
        setBorrowedError(prev => ({ ...prev, [userId]: e.response?.data?.message || 'Failed to load borrowed books' }));
      } finally {
        setBorrowedLoading(prev => ({ ...prev, [userId]: false }));
      }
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

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminAPI.updateUserRole(userId, newRole);
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, role: newRole } : u));
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update role');
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await adminAPI.deleteUser(userId);
      setUsers(prev => prev.filter(u => u._id !== userId));
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to delete user');
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error when user starts typing
    if (formErrors[name]) {
      setFormErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.title.trim()) {
      errors.title = 'Title is required';
    }

    if (!formData.author.trim()) {
      errors.author = 'Author is required';
    }

    if (!formData.category.trim()) {
      errors.category = 'Category is required';
    }

    if (!formData.totalCopies || formData.totalCopies < 1) {
      errors.totalCopies = 'Total copies must be at least 1';
    }

    if (formData.availableCopies < 0 || formData.availableCopies > formData.totalCopies) {
      errors.availableCopies = 'Available copies must be between 0 and total copies';
    }

    if (formData.publishedYear && (formData.publishedYear < 1000 || formData.publishedYear > new Date().getFullYear())) {
      errors.publishedYear = 'Please enter a valid year';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      const bookData = {
        ...formData,
        totalCopies: parseInt(formData.totalCopies),
        availableCopies: parseInt(formData.availableCopies),
        publishedYear: formData.publishedYear ? parseInt(formData.publishedYear) : undefined
      };

      if (editingBook) {
        await booksAPI.updateBook(editingBook._id, bookData);
        setBooks(prev => prev.map(book => 
          book._id === editingBook._id ? { ...book, ...bookData } : book
        ));
      } else {
        const response = await booksAPI.createBook(bookData);
        setBooks(prev => [response.data.data, ...prev]);
      }

      handleCloseModal();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save book');
    }
  };

  const handleEdit = (book) => {
    setEditingBook(book);
    setFormData({
      title: book.title,
      author: book.author,
      category: book.category || book.genre || '',
      isbn: book.isbn || '',
      description: book.description || '',
      totalCopies: book.totalCopies || 1,
      availableCopies: book.availableCopies || (book.available ? 1 : 0),
      publishedYear: book.publishedYear || '',
      publisher: book.publisher || '',
      coverImage: book.coverImage || book.image || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (bookId) => {
    if (!window.confirm('Are you sure you want to delete this book?')) {
      return;
    }

    try {
      await booksAPI.deleteBook(bookId);
      setBooks(prev => prev.filter(book => book._id !== bookId));
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to delete book');
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingBook(null);
    setFormData({
      title: '',
      author: '',
      category: '',
      isbn: '',
      description: '',
      totalCopies: 1,
      availableCopies: 1,
      publishedYear: '',
      publisher: '',
      coverImage: ''
    });
    setFormErrors({});
  };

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
          <div className="admin-panel">
            <h1 className="mb-4">🛠️ Admin Panel</h1>

            <ul className="nav nav-tabs mb-4">
              <li className="nav-item">
                <button className={`nav-link ${activeTab === 'books' ? 'active' : ''}`} onClick={() => setActiveTab('books')}>Books</button>
              </li>
              <li className="nav-item">
                <button className={`nav-link ${activeTab === 'users' ? 'active' : ''}`} onClick={() => setActiveTab('users')}>Users</button>
              </li>
            </ul>

            {activeTab === 'books' && (
              <>
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <h2 className="h4 m-0">Manage Books</h2>
                  <button
                    className="btn btn-primary"
                    onClick={() => setShowModal(true)}
                  >
                    Add New Book
                  </button>
                </div>

                {error && (
                  <div className="error-message">
                    {error}
                  </div>
                )}

                <div className="table-responsive">
                  <table className="table table-striped">
                    <thead>
                      <tr>
                        <th>Title</th>
                        <th>Author</th>
                        <th>Category</th>
                        <th>Copies</th>
                        <th>Available</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {books.map(book => (
                        <tr key={book._id}>
                          <td>
                            <strong>{book.title}</strong>
                            {book.publishedYear && (
                              <div className="text-muted small">({book.publishedYear})</div>
                            )}
                          </td>
                          <td>{book.author}</td>
                          <td>
                            <span className="badge bg-secondary">{book.category || book.genre}</span>
                          </td>
                          <td>{book.totalCopies || 'N/A'}</td>
                          <td>
                            <span className={`badge ${(book.availableCopies === 0 || (book.availableCopies === undefined && !book.available)) ? 'bg-danger' : (book.availableCopies <= 2 || (book.availableCopies === undefined && book.available)) ? 'bg-warning' : 'bg-success'}`}>
                              {book.availableCopies !== undefined ? book.availableCopies : (book.available ? 'Available' : 'Unavailable')}
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn btn-sm btn-outline-primary me-2"
                              onClick={() => handleEdit(book)}
                            >
                              Edit
                            </button>
                            <button
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => handleDelete(book._id)}
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {books.length === 0 && (
                  <div className="text-center py-5">
                    <h3>No books found</h3>
                    <p className="text-muted">Add your first book to get started!</p>
                  </div>
                )}
              </>
            )}

            {activeTab === 'users' && (
              <>
                <div className="d-flex justify-content-between align-items-center mb-4">
                  <h2 className="h4 m-0">Manage Users</h2>
                  <button className="btn btn-outline-secondary" onClick={fetchUsers}>Refresh</button>
                </div>

                {usersError && (
                  <div className="error-message">{usersError}</div>
                )}

                {usersLoading ? (
                  <div className="loading-spinner">
                    <div className="spinner-border text-primary" role="status">
                      <span className="visually-hidden">Loading...</span>
                    </div>
                  </div>
                ) : (
                  <div className="table-responsive">
                    <table className="table table-striped align-middle">
                      <thead>
                        <tr>
                          <th style={{ width: '50%' }}>Name</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {users.map(u => (
                          <React.Fragment key={u._id}>
                            <tr>
                              <td>
                                <button
                                  className="btn btn-link text-decoration-none p-0 me-2"
                                  onClick={() => toggleUserBorrowed(u._id)}
                                  title="Show borrowed books"
                                >
                                  {expandedUserId === u._id ? '▼' : '▶'}
                                </button>
                                <strong>{u.name}</strong>
                                <span className="badge bg-dark float-end">₹{(u.totalDue || 0).toFixed ? (u.totalDue || 0).toFixed(2) : (u.totalDue || 0)}</span>
                              </td>
                              <td>{u.email}</td>
                              <td>
                                <select
                                  className="form-select form-select-sm w-auto"
                                  value={u.role}
                                  onChange={(e) => handleRoleChange(u._id, e.target.value)}
                                >
                                  <option value="user">user</option>
                                  <option value="admin">admin</option>
                                </select>
                              </td>
                              <td>
                                <button
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => handleDeleteUser(u._id)}
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                            {expandedUserId === u._id && (
                              <tr>
                                <td colSpan={4}>
                                  {borrowedLoading[u._id] ? (
                                    <div className="d-flex align-items-center text-muted">
                                      <div className="spinner-border spinner-border-sm me-2" role="status" />
                                      Loading borrowed books...
                                    </div>
                                  ) : borrowedError[u._id] ? (
                                    <div className="text-danger">{borrowedError[u._id]}</div>
                                  ) : (
                                    <div className="p-2 bg-light border rounded">
                                      {borrowedByUser[u._id] && borrowedByUser[u._id].borrowedBooks && borrowedByUser[u._id].borrowedBooks.length > 0 ? (
                                        <>
                                          <ul className="list-group mb-3">
                                            {borrowedByUser[u._id].borrowedBooks.map((bb, idx) => (
                                              <li key={idx} className="list-group-item d-flex justify-content-between align-items-start">
                                                <div className="ms-2 me-auto">
                                                  <div className="fw-bold">{bb.bookId?.title || 'Unknown Title'}</div>
                                                  <div className="small text-muted">
                                                    {bb.bookId?.author ? `by ${bb.bookId.author}` : ''}
                                                    {bb.issueDate && ` • Issued: ${new Date(bb.issueDate).toLocaleDateString()}`}
                                                    {bb.dueDate && ` • Due: ${new Date(bb.dueDate).toLocaleDateString()}`}
                                                  </div>
                                                </div>
                                                <div className="text-end">
                                                  {!bb.returned && bb.isOverdue && (
                                                    <span className="badge bg-danger me-2">Overdue</span>
                                                  )}
                                                  <span className="badge bg-secondary">₹{(bb.returned ? (bb.fine || 0) : (bb.fine || 0)).toFixed ? (bb.fine || 0).toFixed(2) : (bb.fine || 0)}</span>
                                                </div>
                                              </li>
                                            ))}
                                          </ul>
                                          <div className="d-flex justify-content-end">
                                            <div className="fw-bold">Total Due: <span className="badge bg-dark">₹{(borrowedByUser[u._id].totalDue || 0).toFixed ? (borrowedByUser[u._id].totalDue || 0).toFixed(2) : (borrowedByUser[u._id].totalDue || 0)}</span></div>
                                          </div>
                                        </>
                                      ) : (
                                        <div className="text-muted">No borrowed books.</div>
                                      )}
                                    </div>
                                  )}
                                </td>
                              </tr>
                            )}
                          </React.Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Add/Edit Book Modal */}
      {showModal && (
        <div className="modal show d-block" tabIndex="-1" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editingBook ? 'Edit Book' : 'Add New Book'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={handleCloseModal}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="title" className="form-label">Title *</label>
                      <input
                        type="text"
                        className={`form-control ${formErrors.title ? 'is-invalid' : ''}`}
                        id="title"
                        name="title"
                        value={formData.title}
                        onChange={handleInputChange}
                        placeholder="Enter book title"
                      />
                      {formErrors.title && (
                        <div className="invalid-feedback">{formErrors.title}</div>
                      )}
                    </div>
                    <div className="col-md-6 mb-3">
                      <label htmlFor="author" className="form-label">Author *</label>
                      <input
                        type="text"
                        className={`form-control ${formErrors.author ? 'is-invalid' : ''}`}
                        id="author"
                        name="author"
                        value={formData.author}
                        onChange={handleInputChange}
                        placeholder="Enter author name"
                      />
                      {formErrors.author && (
                        <div className="invalid-feedback">{formErrors.author}</div>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="category" className="form-label">Category *</label>
                      <input
                        type="text"
                        className={`form-control ${formErrors.category ? 'is-invalid' : ''}`}
                        id="category"
                        name="category"
                        value={formData.category}
                        onChange={handleInputChange}
                        placeholder="Enter category"
                        list="categories"
                      />
                      <datalist id="categories">
                        {categories.map(category => (
                          <option key={category} value={category} />
                        ))}
                      </datalist>
                      {formErrors.category && (
                        <div className="invalid-feedback">{formErrors.category}</div>
                      )}
                    </div>
                    <div className="col-md-6 mb-3">
                      <label htmlFor="isbn" className="form-label">ISBN</label>
                      <input
                        type="text"
                        className="form-control"
                        id="isbn"
                        name="isbn"
                        value={formData.isbn}
                        onChange={handleInputChange}
                        placeholder="Enter ISBN (optional)"
                      />
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="totalCopies" className="form-label">Total Copies *</label>
                      <input
                        type="number"
                        className={`form-control ${formErrors.totalCopies ? 'is-invalid' : ''}`}
                        id="totalCopies"
                        name="totalCopies"
                        value={formData.totalCopies}
                        onChange={handleInputChange}
                        min="1"
                      />
                      {formErrors.totalCopies && (
                        <div className="invalid-feedback">{formErrors.totalCopies}</div>
                      )}
                    </div>
                    <div className="col-md-6 mb-3">
                      <label htmlFor="availableCopies" className="form-label">Available Copies *</label>
                      <input
                        type="number"
                        className={`form-control ${formErrors.availableCopies ? 'is-invalid' : ''}`}
                        id="availableCopies"
                        name="availableCopies"
                        value={formData.availableCopies}
                        onChange={handleInputChange}
                        min="0"
                        max={formData.totalCopies}
                      />
                      {formErrors.availableCopies && (
                        <div className="invalid-feedback">{formErrors.availableCopies}</div>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label htmlFor="publishedYear" className="form-label">Published Year</label>
                      <input
                        type="number"
                        className={`form-control ${formErrors.publishedYear ? 'is-invalid' : ''}`}
                        id="publishedYear"
                        name="publishedYear"
                        value={formData.publishedYear}
                        onChange={handleInputChange}
                        min="1000"
                        max={new Date().getFullYear()}
                        placeholder="Enter year (optional)"
                      />
                      {formErrors.publishedYear && (
                        <div className="invalid-feedback">{formErrors.publishedYear}</div>
                      )}
                    </div>
                    <div className="col-md-6 mb-3">
                      <label htmlFor="publisher" className="form-label">Publisher</label>
                      <input
                        type="text"
                        className="form-control"
                        id="publisher"
                        name="publisher"
                        value={formData.publisher}
                        onChange={handleInputChange}
                        placeholder="Enter publisher (optional)"
                      />
                    </div>
                  </div>

                  <div className="mb-3">
                    <label htmlFor="coverImage" className="form-label">Cover Image URL</label>
                    <input
                      type="url"
                      className="form-control"
                      id="coverImage"
                      name="coverImage"
                      value={formData.coverImage}
                      onChange={handleInputChange}
                      placeholder="Enter cover image URL (optional)"
                    />
                  </div>

                  <div className="mb-3">
                    <label htmlFor="description" className="form-label">Description</label>
                    <textarea
                      className="form-control"
                      id="description"
                      name="description"
                      value={formData.description}
                      onChange={handleInputChange}
                      rows="3"
                      placeholder="Enter book description (optional)"
                    />
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={handleCloseModal}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary">
                    {editingBook ? 'Update Book' : 'Add Book'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
