const mongoose = require('mongoose');

const flashcardSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, 'Question is required.'],
      trim: true,
      maxlength: [1000, 'Question cannot exceed 1000 characters.'],
    },
    answer: {
      type: String,
      required: [true, 'Answer is required.'],
      trim: true,
      maxlength: [2000, 'Answer cannot exceed 2000 characters.'],
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [60, 'Category cannot exceed 60 characters.'],
    },
    explanation: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1500, 'Explanation cannot exceed 1500 characters.'],
    },
    studyStatus: {
      type: String,
      enum: ['unstudied', 'known', 'needs_practice'],
      default: 'unstudied',
    },
    timesReviewed: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastReviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Normalise empty category strings before validation runs
flashcardSchema.pre('validate', function (next) {
  if (!this.category || !this.category.trim()) {
    this.category = 'General';
  }
  next();
});

module.exports = mongoose.model('Flashcard', flashcardSchema);
