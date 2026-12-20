document.addEventListener('DOMContentLoaded', () => {
  setGreeting();
  loadDashboard();
});

function setGreeting() {
  const greetingEl = document.getElementById('greetingText');
  if (!greetingEl) return;

  const hour = new Date().getHours();
  if (hour < 12) {
    greetingEl.textContent = 'Good morning';
  } else if (hour < 17) {
    greetingEl.textContent = 'Good afternoon';
  } else {
    greetingEl.textContent = 'Good evening';
  }
}

async function loadDashboard() {
  const loadingEl = document.getElementById('recentLoading');
  const listEl = document.getElementById('recentList');
  const emptyEl = document.getElementById('dashboardEmpty');

  try {
    const stats = await window.FlashcardAPI.getStats();

    document.getElementById('statTotal').textContent = String(stats.totalFlashcards);
    document.getElementById('statCategories').textContent = String(stats.totalCategories);
    document.getElementById('statLearned').textContent = String(stats.learnedCount);
    document.getElementById('statRevision').textContent = String(stats.needsRevisionCount);

    loadingEl.classList.add('hidden');

    if (!stats.recentFlashcards || stats.recentFlashcards.length === 0) {
      listEl.classList.add('hidden');
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');
    listEl.classList.remove('hidden');
    renderRecentFlashcards(listEl, stats.recentFlashcards);
  } catch (error) {
    loadingEl.textContent = 'Could not load dashboard data. Make sure the server and MongoDB are running.';
    window.StudyDeck.showToast(error.message, 'error');
  }
}

function renderRecentFlashcards(container, cards) {
  container.textContent = '';

  cards.forEach((card) => {
    const item = document.createElement('article');
    item.className = 'recent-item';

    const body = document.createElement('div');
    body.className = 'recent-item-body';

    const question = document.createElement('p');
    question.className = 'recent-item-question';
    question.textContent = card.question;

    const meta = document.createElement('div');
    meta.className = 'recent-item-meta';

    const categoryBadge = document.createElement('span');
    categoryBadge.className = 'badge badge-category';
    categoryBadge.textContent = card.category;

    const statusInfo = window.StudyDeck.getStatusInfo(card.studyStatus);
    const statusBadge = document.createElement('span');
    statusBadge.className = `badge ${statusInfo.className}`;
    statusBadge.textContent = statusInfo.label;

    const dateLabel = document.createElement('span');
    dateLabel.className = 'card-timestamp';
    dateLabel.textContent = `Added ${window.StudyDeck.formatDate(card.createdAt)}`;

    meta.append(categoryBadge, statusBadge, dateLabel);
    body.append(question, meta);

    const editLink = document.createElement('a');
    editLink.className = 'btn btn-secondary btn-sm';
    editLink.href = `/pages/edit-flashcard.html?id=${encodeURIComponent(card._id)}`;
    editLink.textContent = 'Edit';

    item.append(body, editLink);
    container.appendChild(item);
  });
}
