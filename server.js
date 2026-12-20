require('dotenv').config();

const path = require('path');
const express = require('express');
const connectDB = require('./config/db');
const flashcardRoutes = require('./routes/flashcardRoutes');
const statsRoutes = require('./routes/statsRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/flashcards', flashcardRoutes);
app.use('/api/stats', statsRoutes);

// Return 404 JSON for unknown API routes instead of HTML
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

// Central error handler keeps internal details hidden from the client
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON request body.' });
  }

  if (err.name === 'ValidationError') {
    const firstMessage =
      Object.values(err.errors)[0]?.message || 'Validation failed.';
    return res.status(400).json({ message: firstMessage });
  }

  console.error('Server error:', err.message);
  res.status(500).json({
    message: 'Something went wrong on the server. Please try again.',
  });
});

async function startServer() {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`StudyDeck server running at http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Server did not start because MongoDB connection failed.');
    process.exit(1);
  }
}

startServer();
