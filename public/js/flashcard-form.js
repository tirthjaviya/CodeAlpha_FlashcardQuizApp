const DEFAULT_CATEGORIES = [
  'General',
  'JavaScript',
  'DBMS',
  'Networking',
  'Operating Systems',
  'Data Structures',
];

let isSubmitting = false;
let editingCardId = null;

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('flashcardForm');
  if (!form) return;

  const mode = form.dataset.mode;
  loadCategorySuggestions();
  setupValidationClear();

  if (mode === 'edit') {
    initializeEditMode();
  }

  form.addEventListener('submit', (event) => handleFormSubmit(event, mode));
});

function setupValidationClear() {
  const questionInput = document.getElementById('questionInput');
  const answerInput = document.getElementById('answerInput');

  questionInput.addEventListener('input', () => {
    questionInput.classList.remove('is-invalid');
    document.getElementById('questionError').textContent = '';
  });

  answerInput.addEventListener('input', () => {
    answerInput.classList.remove('is-invalid');
    document.getElementById('answerError').textContent = '';
  });
}

async function loadCategorySuggestions() {
  const container = document.getElementById('categorySuggestions');
  const categoryInput = document.getElementById('categoryInput');
  if (!container || !categoryInput) return;

  let categories = [...DEFAULT_CATEGORIES];

  try {
    const stats = await window.FlashcardAPI.getStats();
    const merged = new Set([...(stats.categories || []), ...DEFAULT_CATEGORIES]);
    categories = Array.from(merged).slice(0, 8);
  } catch {
    // Fall back to default suggestions
  }

  container.textContent = '';
  categories.forEach((name) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = name;
    chip.addEventListener('click', () => {
      categoryInput.value = name;
      highlightActiveChip(container, name);
    });
    container.appendChild(chip);
  });

  categoryInput.addEventListener('input', () => {
    highlightActiveChip(container, categoryInput.value.trim());
  });
}

function highlightActiveChip(container, value) {
  container.querySelectorAll('.chip').forEach((chip) => {
    chip.classList.toggle(
      'active',
      chip.textContent.toLowerCase() === value.toLowerCase()
    );
  });
}

async function initializeEditMode() {
  const params = new URLSearchParams(window.location.search);
  editingCardId = params.get('id');

  const loadingEl = document.getElementById('editLoading');
  const notFoundEl = document.getElementById('editNotFound');
  const containerEl = document.getElementById('editCardContainer');

  if (!editingCardId) {
    loadingEl.classList.add('hidden');
    notFoundEl.classList.remove('hidden');
    return;
  }

  try {
    const { flashcard } = await window.FlashcardAPI.getFlashcardById(editingCardId);

    document.getElementById('questionInput').value = flashcard.question || '';
    document.getElementById('answerInput').value = flashcard.answer || '';
    document.getElementById('categoryInput').value = flashcard.category || '';
    document.getElementById('explanationInput').value = flashcard.explanation || '';

    loadingEl.classList.add('hidden');
    containerEl.classList.remove('hidden');
  } catch (error) {
    loadingEl.classList.add('hidden');
    notFoundEl.classList.remove('hidden');
    window.StudyDeck.showToast(error.message, 'error');
  }
}

function validateForm() {
  const questionInput = document.getElementById('questionInput');
  const answerInput = document.getElementById('answerInput');
  const questionError = document.getElementById('questionError');
  const answerError = document.getElementById('answerError');

  const question = questionInput.value.trim();
  const answer = answerInput.value.trim();
  let isValid = true;

  if (!question) {
    questionInput.classList.add('is-invalid');
    questionError.textContent = 'Please enter a question.';
    isValid = false;
  }

  if (!answer) {
    answerInput.classList.add('is-invalid');
    answerError.textContent = 'Please enter an answer.';
    isValid = false;
  }

  return isValid;
}

async function handleFormSubmit(event, mode) {
  event.preventDefault();
  if (isSubmitting) return;
  if (!validateForm()) return;

  const submitBtn = document.getElementById('submitCardBtn');
  const originalLabel = submitBtn.textContent;

  const payload = {
    question: document.getElementById('questionInput').value.trim(),
    answer: document.getElementById('answerInput').value.trim(),
    category: document.getElementById('categoryInput').value.trim() || 'General',
    explanation: document.getElementById('explanationInput').value.trim(),
  };

  isSubmitting = true;
  submitBtn.disabled = true;
  submitBtn.textContent = mode === 'edit' ? 'Saving...' : 'Creating...';

  try {
    if (mode === 'edit') {
      await window.FlashcardAPI.updateFlashcard(editingCardId, payload);
      window.StudyDeck.queueToast('Flashcard updated successfully.', 'success');
    } else {
      await window.FlashcardAPI.createFlashcard(payload);
      window.StudyDeck.queueToast('Flashcard created successfully.', 'success');
    }

    window.location.href = '/pages/library.html';
  } catch (error) {
    window.StudyDeck.showToast(error.message, 'error');
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.textContent = originalLabel;
  }
}
