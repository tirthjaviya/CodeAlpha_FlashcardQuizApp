const libraryState = {
  search: '',
  category: 'All',
  pendingDeleteId: null,
  debounceTimer: null,
};

document.addEventListener('DOMContentLoaded', () => {
  setupLibraryControls();
  setupDeleteModal();
  loadCategories();
  loadFlashcards();
});

function setupLibraryControls() {
  const searchInput = document.getElementById('searchInput');
  const categoryFilter = document.getElementById('categoryFilter');

  searchInput.addEventListener('input', () => {
    clearTimeout(libraryState.debounceTimer);
    libraryState.debounceTimer = setTimeout(() => {
      libraryState.search = searchInput.value;
      loadFlashcards();
    }, 220);
  });

  categoryFilter.addEventListener('change', () => {
    libraryState.category = categoryFilter.value;
    loadFlashcards();
  });
}

async function loadCategories() {
  const select = document.getElementById('categoryFilter');
  try {
    const stats = await window.FlashcardAPI.getStats();
    const currentValue = select.value || 'All';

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

    const stillExists = Array.from(select.options).some(
      (opt) => opt.value === currentValue
    );
    select.value = stillExists ? currentValue : 'All';
    libraryState.category = select.value;
  } catch {
    // Category dropdown falls back to "All Categories"
  }
}

async function loadFlashcards() {
  const loadingEl = document.getElementById('libraryLoading');
  const gridEl = document.getElementById('flashcardGrid');
  const emptyEl = document.getElementById('libraryEmpty');
  const countEl = document.getElementById('libraryCount');

  loadingEl.classList.remove('hidden');
  gridEl.classList.add('hidden');
  emptyEl.classList.add('hidden');

  try {
    const { flashcards } = await window.FlashcardAPI.getFlashcards({
      search: libraryState.search,
      category: libraryState.category,
    });

    loadingEl.classList.add('hidden');
    const total = flashcards.length;
    countEl.textContent =
      total === 1 ? 'Showing 1 flashcard' : `Showing ${total} flashcards`;

    if (total === 0) {
      renderEmptyState();
      emptyEl.classList.remove('hidden');
      return;
    }

    renderFlashcardGrid(gridEl, flashcards);
    gridEl.classList.remove('hidden');
  } catch (error) {
    loadingEl.textContent = 'Could not load flashcards.';
    window.StudyDeck.showToast(error.message, 'error');
  }
}

function renderEmptyState() {
  const titleEl = document.getElementById('emptyTitle');
  const msgEl = document.getElementById('emptyMessage');
  const actionsEl = document.getElementById('emptyActions');
  const isFiltered =
    libraryState.search.trim().length > 0 || libraryState.category !== 'All';

  actionsEl.textContent = '';

  if (isFiltered) {
    titleEl.textContent = 'No matching flashcards';
    msgEl.textContent =
      'Try a different search keyword or switch back to all categories.';

    const clearBtn = document.createElement('button');
    clearBtn.type = 'button';
    clearBtn.className = 'btn btn-secondary';
    clearBtn.textContent = 'Clear Filters';
    clearBtn.addEventListener('click', () => {
      libraryState.search = '';
      libraryState.category = 'All';
      document.getElementById('searchInput').value = '';
      document.getElementById('categoryFilter').value = 'All';
      loadFlashcards();
    });
    actionsEl.appendChild(clearBtn);
  } else {
    titleEl.textContent = 'Your library is empty';
    msgEl.textContent =
      'Add your first flashcard to start organizing your study material.';

    const addLink = document.createElement('a');
    addLink.href = '/pages/add-flashcard.html';
    addLink.className = 'btn btn-primary';
    addLink.textContent = 'Add Flashcard';
    actionsEl.appendChild(addLink);
  }
}

function renderFlashcardGrid(container, flashcards) {
  container.textContent = '';

  flashcards.forEach((card) => {
    const article = document.createElement('article');
    article.className = 'library-card';

    const top = document.createElement('div');
    top.className = 'library-card-top';

    const categoryBadge = document.createElement('span');
    categoryBadge.className = 'badge badge-category';
    categoryBadge.textContent = card.category;

    const statusInfo = window.StudyDeck.getStatusInfo(card.studyStatus);
    const statusBadge = document.createElement('span');
    statusBadge.className = `badge ${statusInfo.className}`;
    statusBadge.textContent = statusInfo.label;

    top.append(categoryBadge, statusBadge);

    const question = document.createElement('h2');
    question.className = 'library-card-question';
    question.textContent = card.question;

    const answer = document.createElement('p');
    answer.className = 'library-card-answer';
    answer.textContent = card.answer;

    const footer = document.createElement('div');
    footer.className = 'library-card-footer';

    const updated = document.createElement('span');
    updated.className = 'card-timestamp';
    updated.textContent = `Updated ${window.StudyDeck.formatDate(card.updatedAt)}`;

    const actions = document.createElement('div');
    actions.className = 'card-actions';

    const editLink = document.createElement('a');
    editLink.className = 'btn btn-secondary btn-sm';
    editLink.href = `/pages/edit-flashcard.html?id=${encodeURIComponent(card._id)}`;
    editLink.textContent = 'Edit';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger-soft btn-sm';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => openDeleteModal(card));

    actions.append(editLink, deleteBtn);
    footer.append(updated, actions);

    article.append(top, question, answer, footer);
    container.appendChild(article);
  });
}

function setupDeleteModal() {
  const modal = document.getElementById('deleteModal');
  const cancelBtn = document.getElementById('cancelDeleteBtn');
  const confirmBtn = document.getElementById('confirmDeleteBtn');

  cancelBtn.addEventListener('click', closeDeleteModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeDeleteModal();
  });

  confirmBtn.addEventListener('click', async () => {
    if (!libraryState.pendingDeleteId) return;

    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Deleting...';

    try {
      await window.FlashcardAPI.deleteFlashcard(libraryState.pendingDeleteId);
      closeDeleteModal();
      window.StudyDeck.showToast('Flashcard deleted.', 'success');
      await loadCategories();
      await loadFlashcards();
    } catch (error) {
      window.StudyDeck.showToast(error.message, 'error');
    } finally {
      confirmBtn.disabled = false;
      confirmBtn.textContent = 'Delete';
    }
  });
}

function openDeleteModal(card) {
  libraryState.pendingDeleteId = card._id;
  const messageEl = document.getElementById('deleteModalMessage');
  const preview =
    card.question.length > 80
      ? `${card.question.slice(0, 80)}...`
      : card.question;
  messageEl.textContent = `Delete "${preview}"? This action cannot be undone.`;
  document.getElementById('deleteModal').hidden = false;
}

function closeDeleteModal() {
  libraryState.pendingDeleteId = null;
  document.getElementById('deleteModal').hidden = true;
}
