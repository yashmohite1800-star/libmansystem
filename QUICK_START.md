# 🚀 Quick Start Guide

## Current Status
Both frontend and backend servers should be running:
- Frontend: http://localhost:3000
- Backend: http://localhost:5000

## Quick Test

### 1. Check if you're logged in
Open http://localhost:3000 in your browser. If you see the login page, you need to log in first.

### 2. Login
Use these credentials:
- Email: `admin@library.com`
- Password: `admin123`

OR

- Email: `john@example.com`
- Password: `user123`

### 3. Try to borrow a book
1. Go to the Books page
2. Click "Borrow Book" on any available book
3. Check the browser console (F12) for debugging information

### 4. Check the console logs
You should see:
```
Attempting to borrow book: [bookId]
Book data: { ... }
Token: [your-jwt-token]
Borrow response: { success: true, ... }
```

## If Books Show "No copies available"

This means the books in your database have the old schema. Here are your options:

### Option 1: Clear Database and Reseed (Recommended)
This will give you fresh data with the correct schema:

```bash
# Stop all servers first
taskkill /F /IM node.exe

# Seed the database
cd C:\library-management\backend
node seedData.js

# Start backend
node server.js

# In a new terminal, start frontend
cd C:\library-management\frontend
npm run dev
```

Then login with: admin@library.com / admin123

### Option 2: Keep Existing Data
The code should work with the existing schema, but you need to:
1. Make sure you're logged in
2. Check browser console for actual error messages
3. Check network tab to see the API response

## If Borrowing Still Doesn't Work

### Check Authentication
1. Open DevTools (F12)
2. Go to Application > Local Storage > http://localhost:3000
3. Check if you have:
   - `token`: Should have a long JWT string
   - `user`: Should have user data
4. If missing, log out and log in again

### Check API Response
1. Open DevTools (F12)
2. Go to Network tab
3. Try to borrow a book
4. Look for the request to `/api/books/borrow/[bookId]`
5. Click on it and check:
   - **Status**: Should be 200 (not 401, 400, or 500)
   - **Response**: Should show success message
   - **Headers**: Should have Authorization header

### Common Error Messages

| Error Message | Cause | Solution |
|--------------|-------|----------|
| "Not authorized, no token" | Not logged in | Log in first |
| "No copies available for borrowing" | Book not available OR schema mismatch | Check book data in console |
| "You have already borrowed this book" | Already borrowed | Check "My Books" page |
| "Server error" | Backend error | Check backend console for errors |

## Test Return Function

1. Go to "My Books" page
2. Click "Return Book" on any borrowed book
3. You should see the fine amount (if overdue)
4. Book should be marked as returned

## Need Help?

Check the TROUBLESHOOTING.md file for detailed debugging steps.

## Sample Data After Seeding

After running `node seedData.js`, you'll have:
- 2 users (admin and regular user)
- 10 sample books with correct schema
- All books available for borrowing

