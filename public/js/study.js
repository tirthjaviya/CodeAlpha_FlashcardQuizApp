const studyState = {
  cards: [],
  currentIndex: 0,
  isAnswerVisible: false,
  selectedCategory: 'All',
  sessionResults: new Map(), // cardId -> 'known' | 'needs_practice'
  isSavingProgress: false,
};

document.addEventListener('DOMContentLoaded', () => {
  setupStudyControls();
  loadStudyCategories();
  loadStudyDeck();
});

function setupStudyControls() {
  document.getElementById('studyCategorySelect').addEventListener('change', (event) => {
    studyState.selectedCategory = event.target.value;
    loadStudyDeck();
  });

  document.getElementById('toggleAnswerBtn').addEventListener('click', toggleAnswer);
  document.getElementById('prevCardBtn').addEventListener('click', goToPreviousCard);
  document.getElementById('nextCardBtn').addEventListener('click', goToNextCard);

  document.getElementById('knowThisBtn').addEventListener('click', () => {
    recordProgress('known');
  });

  document.getElementById('needsPracticeBtn').addEventListener('click', () => {
    recordProgress('needs_practice');
  });

  document.getElementById('restartStudyBtn').addEventListener('click', () => {
    studyState.currentIndex = 0;
    studyState.isAnswerVisible = false;
    studyState.sessionResults.clear();
    document.getElementById('studyComplete').classList.add('hidden');
    document.getElementById('studyWorkspace').classList.remove('hidden');
    renderCurrentCard();
  });

  document.addEventListener('keydown', (event) => {
    const workspace = document.getElementById('studyWorkspace');
    if (workspace.classList.contains('hidden')) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) return;

    if (event.code === 'Space') {
      event.preventDefault();
      toggleAnswer();
    } else if (event.key === 'ArrowRight') {
      goToNextCard();
    } else if (event.key === 'ArrowLeft') {
      goToPreviousCard();
    }
  });
}

async function loadStudyCategories() {
  const select = document.getElementById('studyCategorySelect');
  try {
    const stats = await window.FlashcardAPI.getStats();
    select.textContent = '';

    const allOption = document.createElement('option');
    allOption.value = 'All';
    allOption.textContent = 'All Categories';
    select.appendChild(allOption);

    (stats.categories || []).forEach((category) => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      select.appendChild(option);
    });
  } catch {
    // Keep default "All Categories"
  }
}

async function loadStudyDeck() {
  const loadingEl = document.getElementById('studyLoading');
  const emptyEl = document.getElementById('studyEmpty');
  const workspaceEl = document.getElementById('studyWorkspace');
  const completeEl = document.getElementById('studyComplete');

  loadingEl.classList.remove('hidden');
  emptyEl.classList.add('hidden');
  workspaceEl.classList.add('hidden');
  completeEl.classList.add('hidden');

  try {
    const { flashcards } = await window.FlashcardAPI.getFlashcards({
      category: studyState.selectedCategory,
    });

    loadingEl.classList.add('hidden');
    studyState.cards = flashcards;
    studyState.currentIndex = 0;
    studyState.isAnswerVisible = false;
    studyState.sessionResults.clear();

    if (flashcards.length === 0) {
      emptyEl.classList.remove('hidden');
      return;
    }

    workspaceEl.classList.remove('hidden');
    renderCurrentCard();
  } catch (error) {
    loadingEl.textContent = 'Could not load study deck.';
    window.StudyDeck.showToast(error.message, 'error');
  }
}

function renderCurrentCard() {
  const total = studyState.cards.length;
  if (total === 0) return;

  // Keep index safely inside bounds
  if (studyState.currentIndex < 0) studyState.currentIndex = 0;
  if (studyState.currentIndex >= total) studyState.currentIndex = total - 1;

  const card = studyState.cards[studyState.currentIndex];
  const cardNumber = studyState.currentIndex + 1;
  const percent = Math.round((cardNumber / total) * 100);

  document.getElementById('cardCounter').textContent = `Card ${cardNumber} of ${total}`;
  document.getElementById('progressPercent').textContent = `${percent}%`;
  document.getElementById('progressFill').style.width = `${percent}%`;
  document.getElementById('progressTrack').setAttribute('aria-valuenow', String(percent));

  document.getElementById('cardCategory').textContent = card.category;

  const statusBadge = document.getElementById('cardStatusBadge');
  const statusInfo = window.StudyDeck.getStatusInfo(card.studyStatus);
  statusBadge.className = `badge ${statusInfo.className}`;
  statusBadge.textContent = statusInfo.label;

  document.getElementById('cardQuestion').textContent = card.question;
  document.getElementById('cardAnswer').textContent = card.answer;

  const explanationBox = document.getElementById('explanationBox');
  const explanationText = document.getElementById('cardExplanation');
  if (card.explanation && card.explanation.trim()) {
    explanationText.textContent = card.explanation;
    explanationBox.classList.remove('hidden');
  } else {
    explanationText.textContent = '';
    explanationBox.classList.add('hidden');
  }

  updateAnswerVisibility();

  const prevBtn = document.getElementById('prevCardBtn');
  const nextBtn = document.getElementById('nextCardBtn');
  prevBtn.disabled = studyState.currentIndex === 0;
  nextBtn.textContent =
    studyState.currentIndex === total - 1 ? 'Finish Session' : 'Next';
}

function updateAnswerVisibility() {
  const answerPanel = document.getElementById('answerPanel');
  const ratingRow = document.getElementById('ratingRow');
  const toggleBtn = document.getElementById('toggleAnswerBtn');

  if (studyState.isAnswerVisible) {
    answerPanel.classList.remove('hidden');
    ratingRow.classList.remove('hidden');
    toggleBtn.textContent = 'Hide Answer';
  } else {
    answerPanel.classList.add('hidden');
    ratingRow.classList.add('hidden');
    toggleBtn.textContent = 'Show Answer';
  }
}

function toggleAnswer() {
  studyState.isAnswerVisible = !studyState.isAnswerVisible;
  updateAnswerVisibility();
}

function animateCardChange(callback) {
  const cardEl = document.getElementById('studyCard');
  cardEl.classList.add('card-transition');
  setTimeout(() => {
    callback();
    cardEl.classList.remove('card-transition');
  }, 130);
}

function goToPreviousCard() {
  if (studyState.currentIndex <= 0) return;
  animateCardChange(() => {
    studyState.currentIndex -= 1;
    studyState.isAnswerVisible = false;
    renderCurrentCard();
  });
}

function goToNextCard() {
  if (studyState.currentIndex >= studyState.cards.length - 1) {
    showSessionComplete();
    return;
  }
  animateCardChange(() => {
    studyState.currentIndex += 1;
    studyState.isAnswerVisible = false;
    renderCurrentCard();
  });
}

async function recordProgress(studyStatus) {
  if (studyState.isSavingProgress) return;

  const card = studyState.cards[studyState.currentIndex];
  if (!card) return;

  studyState.isSavingProgress = true;
  const knowBtn = document.getElementById('knowThisBtn');
  const practiceBtn = document.getElementById('needsPracticeBtn');
  knowBtn.disabled = true;
  practiceBtn.disabled = true;

  try {
    const { flashcard } = await window.FlashcardAPI.updateStudyProgress(
      card._id,
      studyStatus
    );

    studyState.cards[studyState.currentIndex] = flashcard;
    studyState.sessionResults.set(card._id, studyStatus);

    if (studyState.currentIndex >= studyState.cards.length - 1) {
      showSessionComplete();
    } else {
      goToNextCard();
    }
  } catch (error) {
    window.StudyDeck.showToast(error.message, 'error');
  } finally {
    studyState.isSavingProgress = false;
    knowBtn.disabled = false;
    practiceBtn.disabled = false;
  }
}

function showSessionComplete() {
  document.getElementById('studyWorkspace').classList.add('hidden');
  document.getElementById('studyComplete').classList.remove('hidden');

  let knownCount = 0;
  let practiceCount = 0;

  studyState.sessionResults.forEach((status) => {
    if (status === 'known') knownCount += 1;
    if (status === 'needs_practice') practiceCount += 1;
  });

  document.getElementById('summaryTotal').textContent = String(
    studyState.cards.length
  );
  document.getElementById('summaryKnown').textContent = String(knownCount);
  document.getElementById('summaryPractice').textContent = String(practiceCount);
}
