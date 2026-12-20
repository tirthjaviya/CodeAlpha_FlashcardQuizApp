(function () {
  const THEME_STORAGE_KEY = 'studydeck_theme';
  const FLASH_TOAST_KEY = 'studydeck_flash_toast';

  function getSavedTheme() {
    return localStorage.getItem(THEME_STORAGE_KEY) || 'light';
  }

  function applyTheme(preference) {
    let resolved = preference;
    if (preference === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      resolved = prefersDark ? 'dark' : 'light';
    }
    document.documentElement.setAttribute('data-theme', resolved);
  }

  function setTheme(preference) {
    localStorage.setItem(THEME_STORAGE_KEY, preference);
    applyTheme(preference);
  }

  // Apply theme immediately on load
  applyTheme(getSavedTheme());

  window
    .matchMedia('(prefers-color-scheme: dark)')
    .addEventListener('change', () => {
      if (getSavedTheme() === 'system') {
        applyTheme('system');
      }
    });

  function showToast(message, type = 'default') {
    const container = document.getElementById('toastContainer');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = 'toast';
    if (type === 'success') toast.classList.add('toast-success');
    if (type === 'error') toast.classList.add('toast-error');
    toast.textContent = message;

    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function queueToast(message, type = 'success') {
    sessionStorage.setItem(FLASH_TOAST_KEY, JSON.stringify({ message, type }));
  }

  function flushQueuedToast() {
    const raw = sessionStorage.getItem(FLASH_TOAST_KEY);
    if (!raw) return;
    sessionStorage.removeItem(FLASH_TOAST_KEY);
    try {
      const { message, type } = JSON.parse(raw);
      if (message) showToast(message, type);
    } catch {
      // Ignore malformed sessionStorage values
    }
  }

  function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return '';

    return date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function getStatusInfo(status) {
    switch (status) {
      case 'known':
        return { label: 'Learned', className: 'badge-known' };
      case 'needs_practice':
        return { label: 'Needs Practice', className: 'badge-practice' };
      default:
        return { label: 'Not Studied', className: 'badge-unstudied' };
    }
  }

  function setupMobileNav() {
    const toggle = document.getElementById('navToggle');
    const links = document.getElementById('navLinks');
    if (!toggle || !links) return;

    toggle.addEventListener('click', () => {
      const isOpen = links.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(isOpen));
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    setupMobileNav();
    flushQueuedToast();
  });

  window.StudyDeck = {
    getSavedTheme,
    setTheme,
    showToast,
    queueToast,
    formatDate,
    getStatusInfo,
  };
})();
