# 🔧 Troubleshooting Guide - Library Management System

## Current Issue
Books showing "No copies available for borrowing" error and books not being borrowed/returned.

## Root Cause
The existing database has books with a different schema than what the new code expects:
- **Existing books:** `available` (boolean), `genre` (string)
- **New code expects:** `availableCopies` (number), `totalCopies` (number), `category` (string)

## Fixes Applied

### Backend Fixes
1. ✅ Updated `borrowBook` function to handle both schemas
2. ✅ Updated `returnBook` function to handle both schemas
3. ✅ Updated `deleteBook` function to handle both schemas
4. ✅ Updated `getCategories` to fetch both category and genre fields
5. ✅ Updated `getBorrowedBooks` to populate both fields

### Frontend Fixes
1. ✅ Updated BookCard to display both schemas correctly
2. ✅ Updated availability checking logic
3. ✅ Added debugging console logs
4. ✅ Updated Books page to handle both schemas
5. ✅ Updated BorrowedBooks page to display both fields
6. ✅ Updated AdminPanel to handle both schemas

## Testing Steps

### Step 1: Check if Servers are Running
```bash
# Check backend (should show port 5000)
netstat -an | findstr :5000

# Check frontend (should show port 3000)
netstat -an | findstr :3000
```

### Step 2: Test Backend API Directly
```bash
# Get books
curl http://localhost:5000/api/books

# Check a specific book
curl http://localhost:5000/api/books/68e9be290a042c2a18676728
```

### Step 3: Check Browser Console
1. Open http://localhost:3000
2. Press F12 to open Developer Tools
3. Go to Console tab
4. Try to borrow a book
5. Check for these logs:
   - "Attempting to borrow book: [bookId]"
   - "Book data: [book object]"
   - "Token: [token or null]"
   - "Borrow response: [response]" OR "Borrow error: [error]"

### Step 4: Check Network Tab
1. Open Developer Tools (F12)
2. Go to Network tab
3. Try to borrow a book
4. Look for the request to `/api/books/borrow/[bookId]`
5. Check:
   - Request Status (should be 200)
   - Request Headers (should have Authorization: Bearer [token])
   - Response Data

## Common Issues and Solutions

### Issue 1: User Not Logged In
**Symptom:** Getting 401 Unauthorized error
**Solution:** 
1. Go to http://localhost:3000/login
2. Login with: admin@library.com / admin123
3. Try borrowing again

### Issue 2: Token Not Being Sent
**Symptom:** Console shows "Token: null"
**Solution:**
1. Check if you're logged in
2. Check localStorage in DevTools > Application > Local Storage
3. Should see "token" and "user" keys
4. If missing, log in again

### Issue 3: Backend Not Updated
**Symptom:** Still getting old error messages
**Solution:**
1. Stop all Node processes:
   ```bash
   taskkill /F /IM node.exe
   ```
2. Restart backend:
   ```bash
   cd C:\library-management\backend
   node server.js
   ```
3. Restart frontend:
   ```bash
   cd C:\library-management\frontend
   npm run dev
   ```

### Issue 4: Database Schema Mismatch
**Symptom:** Books show as unavailable even though they should be available
**Solution:** Clear database and reseed with new schema:
```bash
cd C:\library-management\backend
node seedData.js
```

## Quick Fix: Use New Schema
If you want to start fresh with the correct schema:

1. **Stop all servers**
2. **Clear the database:**
   - Open MongoDB Compass
   - Connect to mongodb://localhost:27017
   - Delete the `library_management` database
3. **Seed with new data:**
   ```bash
   cd C:\library-management\backend
   node seedData.js
   ```
4. **Restart servers**
5. **Login with:** admin@library.com / admin123

This will create books with the correct schema (availableCopies, totalCopies, category).

## Debug Information to Collect

When reporting issues, please provide:
1. **Console logs** from browser DevTools
2. **Network tab** showing the API request/response
3. **localStorage** contents (token and user)
4. **Backend console** output (if any errors)
5. **Book data** from the API (curl http://localhost:5000/api/books)

## Contact Points
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- MongoDB: mongodb://localhost:27017

## Sample Accounts
- **Admin:** admin@library.com / admin123
- **User:** john@example.com / user123

