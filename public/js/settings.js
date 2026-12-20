let pendingAction = null;

document.addEventListener('DOMContentLoaded', () => {
  setupThemeControls();
  setupDataActions();
  setupConfirmModal();
  loadCardCount();
});

function setupThemeControls() {
  const buttons = document.querySelectorAll('[data-theme-choice]');
  const activeTheme = window.StudyDeck.getSavedTheme();

  function updateButtons(selected) {
    buttons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.themeChoice === selected);
    });
  }

  updateButtons(activeTheme);

  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const choice = btn.dataset.themeChoice;
      window.StudyDeck.setTheme(choice);
      updateButtons(choice);
      window.StudyDeck.showToast(`Theme set to ${choice}.`, 'success');
    });
  });
}

async function loadCardCount() {
  const countEl = document.getElementById('settingsCardCount');
  try {
    const stats = await window.FlashcardAPI.getStats();
    countEl.textContent = `${stats.totalFlashcards} flashcards (${stats.totalCategories} categories)`;
  } catch {
    countEl.textContent = 'Unavailable';
  }
}

function setupDataActions() {
  document.getElementById('clearHistoryBtn').addEventListener('click', () => {
    openConfirmModal({
      title: 'Clear study history?',
      message:
        'All flashcards will be reset to "Not Studied" and review counts will be cleared. Your questions and answers will remain saved.',
      confirmLabel: 'Clear History',
      action: async () => {
        await window.FlashcardAPI.resetAllStudyProgress();
        window.StudyDeck.showToast('Study history cleared.', 'success');
        await loadCardCount();
      },
    });
  });

  document.getElementById('deleteAllBtn').addEventListener('click', () => {
    openConfirmModal({
      title: 'Delete all flashcards?',
      message:
        'This will permanently delete every flashcard stored in MongoDB. This action cannot be undone.',
      confirmLabel: 'Delete All',
      action: async () => {
        await window.FlashcardAPI.deleteAllFlashcards();
        window.StudyDeck.showToast('All flashcards deleted.', 'success');
        await loadCardCount();
      },
    });
  });
}

function setupConfirmModal() {
  const modal = document.getElementById('confirmModal');
  const cancelBtn = document.getElementById('modalCancelBtn');
  const confirmBtn = document.getElementById('modalConfirmBtn');

  cancelBtn.addEventListener('click', closeConfirmModal);
  modal.addEventListener('click', (event) => {
    if (event.target === modal) closeConfirmModal();
  });

  confirmBtn.addEventListener('click', async () => {
    if (!pendingAction) return;

    confirmBtn.disabled = true;
    const label = confirmBtn.textContent;
    confirmBtn.textContent = 'Working...';

    try {
      await pendingAction();
      closeConfirmModal();
    } catch (error) {
      window.StudyDeck.showToast(error.message, 'error');
    } finally {
      confirmBtn.disabled = false;
      confirmBtn.textContent = label;
    }
  });
}

function openConfirmModal({ title, message, confirmLabel, action }) {
  pendingAction = action;
  document.getElementById('confirmModalTitle').textContent = title;
  document.getElementById('confirmModalMessage').textContent = message;
  document.getElementById('modalConfirmBtn').textContent = confirmLabel;
  document.getElementById('confirmModal').hidden = false;
}

function closeConfirmModal() {
  pendingAction = null;
  document.getElementById('confirmModal').hidden = true;
}
