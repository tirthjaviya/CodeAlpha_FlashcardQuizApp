const express = require('express');
const {
  getFlashcards,
  getFlashcardById,
  createFlashcard,
  updateFlashcard,
  updateStudyProgress,
  deleteFlashcard,
  resetAllStudyProgress,
  deleteAllFlashcards,
} = require('../controllers/flashcardController');

const router = express.Router();

router.get('/', getFlashcards);
router.post('/', createFlashcard);
router.delete('/', deleteAllFlashcards);

// Must stay above /:id so "reset-progress" is not treated as an ID
router.put('/reset-progress', resetAllStudyProgress);

router.get('/:id', getFlashcardById);
router.put('/:id', updateFlashcard);
router.put('/:id/progress', updateStudyProgress);
router.delete('/:id', deleteFlashcard);

module.exports = router;
