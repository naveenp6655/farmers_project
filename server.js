require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { connectDB } = require('./config/db');

const app = express();
const PORT = process.env.PORT || 3000;

// Enable CORS and body parsers
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static assets from public folder
app.use(express.static(path.join(__dirname, 'public')));

// Connect database (auto-falls back to local JSON files if MongoDB is down)
connectDB();

// Mount Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/market', require('./routes/market'));

// Fallback for single page application routing
app.get('*', (req, res, next) => {
  // If request is for an API route, let it pass (it will hit a 404 naturally)
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Express Server
const server = app.listen(PORT, () => {
  console.log('\n=============================================================');
  console.log(`Smart Agro Connect is running!`);
  console.log(`Local Server URL: http://localhost:${PORT}`);
  console.log('NO automatic browser launch will occur as requested.');
  console.log('=============================================================\n');
});

// Handle server errors (e.g. port already in use)
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`\n[ERROR] Port ${PORT} is already in use.`);
    console.error(`  → Stop the other process first, or set a different PORT in your .env file.`);
    console.error(`  → To kill it on Windows: Run "netstat -ano | findstr :${PORT}" then "taskkill /PID <pid> /F"\n`);
  } else {
    console.error('[ERROR] Server error:', err.message);
  }
  process.exit(1);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down server...');
  server.close(() => {
    console.log('Server shut down successfully.');
    process.exit(0);
  });
});
