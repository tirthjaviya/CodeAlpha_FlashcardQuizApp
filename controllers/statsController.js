const Flashcard = require('../models/Flashcard');

async function getStats(req, res, next) {
  try {
    const [
      totalFlashcards,
      learnedCount,
      needsRevisionCount,
      unstudiedCount,
      categories,
      recentFlashcards,
    ] = await Promise.all([
      Flashcard.countDocuments(),
      Flashcard.countDocuments({ studyStatus: 'known' }),
      Flashcard.countDocuments({ studyStatus: 'needs_practice' }),
      Flashcard.countDocuments({ studyStatus: 'unstudied' }),
      Flashcard.distinct('category'),
      Flashcard.find().sort({ createdAt: -1 }).limit(5),
    ]);

    const sortedCategories = categories
      .filter((name) => typeof name === 'string' && name.trim().length > 0)
      .sort((a, b) => a.localeCompare(b));

    res.status(200).json({
      totalFlashcards,
      totalCategories: sortedCategories.length,
      learnedCount,
      needsRevisionCount,
      unstudiedCount,
      categories: sortedCategories,
      recentFlashcards,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getStats,
};
