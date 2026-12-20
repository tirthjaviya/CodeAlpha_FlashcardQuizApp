(function () {
  async function request(url, options = {}) {
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    };

    const response = await fetch(url, config);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || 'Request failed. Please try again.');
    }

    return data;
  }

  function getStats() {
    return request('/api/stats');
  }

  function getFlashcards({ search = '', category = 'All', status = '' } = {}) {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category && category !== 'All') params.set('category', category);
    if (status) params.set('status', status);

    const query = params.toString();
    return request(`/api/flashcards${query ? `?${query}` : ''}`);
  }

  function getFlashcardById(id) {
    return request(`/api/flashcards/${encodeURIComponent(id)}`);
  }

  function createFlashcard(payload) {
    return request('/api/flashcards', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  function updateFlashcard(id, payload) {
    return request(`/api/flashcards/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  function updateStudyProgress(id, studyStatus) {
    return request(`/api/flashcards/${encodeURIComponent(id)}/progress`, {
      method: 'PUT',
      body: JSON.stringify({ studyStatus }),
    });
  }

  function deleteFlashcard(id) {
    return request(`/api/flashcards/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  function resetAllStudyProgress() {
    return request('/api/flashcards/reset-progress', {
      method: 'PUT',
    });
  }

  function deleteAllFlashcards() {
    return request('/api/flashcards', {
      method: 'DELETE',
    });
  }

  window.FlashcardAPI = {
    getStats,
    getFlashcards,
    getFlashcardById,
    createFlashcard,
    updateFlashcard,
    updateStudyProgress,
    deleteFlashcard,
    resetAllStudyProgress,
    deleteAllFlashcards,
  };
})();
