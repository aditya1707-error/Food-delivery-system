# Food Delivery MVP

A local, runnable Food Delivery MVP.

## Prerequisites
- Node.js (>=16)
- MySQL

## Setup

1. **Database**:
   - Create a MySQL database (e.g., `food_delivery`).
   - Import the schema and seed data:
     ```bash
     mysql -u root -p food_delivery < schema.sql
     ```

2. **Backend**:
   - Navigate to `backend/`:
     ```bash
     cd backend
     ```
   - Install dependencies:
     ```bash
     npm install
     ```
   - Create `.env` file based on `.env.example` and update with your DB credentials:
     ```bash
     cp ../.env.example .env
     ```
   - Start the server:
     ```bash
     npm start
     ```
     (or `npm run dev` for hot reload)

3. **Frontend**:
   - Open `frontend/index.html` in your browser.
   - Or serve it using a simple HTTP server (e.g., `npx serve frontend`).

## Features
- List restaurants
- View menu
- Add to cart
- Place order
- View order details

## Testing
- Run backend tests:
  ```bash
  cd backend
  npm test
  ```
