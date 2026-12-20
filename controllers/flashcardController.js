const mongoose = require('mongoose');
const Flashcard = require('../models/Flashcard');

const VALID_STATUSES = ['unstudied', 'known', 'needs_practice'];

function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

// Escape regex special characters so queries like "C++" or "(x)" do not fail
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function validateCardInput(body) {
  const question = typeof body.question === 'string' ? body.question.trim() : '';
  const answer = typeof body.answer === 'string' ? body.answer.trim() : '';
  const category =
    typeof body.category === 'string' && body.category.trim()
      ? body.category.trim()
      : 'General';
  const explanation =
    typeof body.explanation === 'string' ? body.explanation.trim() : '';

  const errors = [];
  if (!question) {
    errors.push('Question is required.');
  } else if (question.length > 1000) {
    errors.push('Question cannot exceed 1000 characters.');
  }

  if (!answer) {
    errors.push('Answer is required.');
  } else if (answer.length > 2000) {
    errors.push('Answer cannot exceed 2000 characters.');
  }

  if (category.length > 60) {
    errors.push('Category cannot exceed 60 characters.');
  }

  if (explanation.length > 1500) {
    errors.push('Explanation cannot exceed 1500 characters.');
  }

  return {
    errors,
    data: { question, answer, category, explanation },
  };
}

async function getFlashcards(req, res, next) {
  try {
    const { search, category, status } = req.query;
    const filter = {};

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (status && VALID_STATUSES.includes(status)) {
      filter.studyStatus = status;
    }

    if (search && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { question: pattern },
        { answer: pattern },
        { category: pattern },
      ];
    }

    const flashcards = await Flashcard.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({ flashcards });
  } catch (error) {
    next(error);
  }
}

async function getFlashcardById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid flashcard ID.' });
    }

    const flashcard = await Flashcard.findById(id);
    if (!flashcard) {
      return res.status(404).json({ message: 'Flashcard not found.' });
    }

    res.status(200).json({ flashcard });
  } catch (error) {
    next(error);
  }
}

async function createFlashcard(req, res, next) {
  try {
    const { errors, data } = validateCardInput(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const flashcard = await Flashcard.create(data);
    res.status(201).json({
      message: 'Flashcard created successfully.',
      flashcard,
    });
  } catch (error) {
    next(error);
  }
}

async function updateFlashcard(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid flashcard ID.' });
    }

    const { errors, data } = validateCardInput(req.body || {});
    if (errors.length > 0) {
      return res.status(400).json({ message: errors[0], errors });
    }

    const flashcard = await Flashcard.findByIdAndUpdate(
      id,
      {
        question: data.question,
        answer: data.answer,
        category: data.category,
        explanation: data.explanation,
      },
      { new: true, runValidators: true }
    );

    if (!flashcard) {
      return res.status(404).json({ message: 'Flashcard not found.' });
    }

    res.status(200).json({
      message: 'Flashcard updated successfully.',
      flashcard,
    });
  } catch (error) {
    next(error);
  }
}

async function updateStudyProgress(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid flashcard ID.' });
    }

    const { studyStatus } = req.body || {};
    if (!['known', 'needs_practice'].includes(studyStatus)) {
      return res.status(400).json({
        message: 'Study status must be either "known" or "needs_practice".',
      });
    }

    const flashcard = await Flashcard.findByIdAndUpdate(
      id,
      {
        $set: {
          studyStatus,
          lastReviewedAt: new Date(),
        },
        $inc: {
          timesReviewed: 1,
        },
      },
      { new: true, runValidators: true }
    );

    if (!flashcard) {
      return res.status(404).json({ message: 'Flashcard not found.' });
    }

    res.status(200).json({
      message: 'Study progress saved.',
      flashcard,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteFlashcard(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid flashcard ID.' });
    }

    const flashcard = await Flashcard.findByIdAndDelete(id);
    if (!flashcard) {
      return res.status(404).json({ message: 'Flashcard not found.' });
    }

    res.status(200).json({ message: 'Flashcard deleted successfully.' });
  } catch (error) {
    next(error);
  }
}

async function resetAllStudyProgress(req, res, next) {
  try {
    const result = await Flashcard.updateMany(
      {},
      {
        $set: {
          studyStatus: 'unstudied',
          timesReviewed: 0,
          lastReviewedAt: null,
        },
      }
    );

    res.status(200).json({
      message: 'Study history cleared.',
      updatedCount: result.modifiedCount,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteAllFlashcards(req, res, next) {
  try {
    const result = await Flashcard.deleteMany({});
    res.status(200).json({
      message: 'All flashcards deleted.',
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getFlashcards,
  getFlashcardById,
  createFlashcard,
  updateFlashcard,
  updateStudyProgress,
  deleteFlashcard,
  resetAllStudyProgress,
  deleteAllFlashcards,
};
