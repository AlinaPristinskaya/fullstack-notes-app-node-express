const form = document.getElementById('note-form');
const titleInput = document.getElementById('title');
const contentInput = document.getElementById('content');
const categoryInput = document.getElementById('category');
const tagsInput = document.getElementById('tags');
const priorityInput = document.getElementById('priority');
const searchInput = document.getElementById('search');
const pinnedFilterInput = document.getElementById('pinned-filter');
const categoryFilterInput = document.getElementById('category-filter');
const tagFilterInput = document.getElementById('tag-filter');
const priorityFilterInput = document.getElementById('priority-filter');
const errorMessage = document.getElementById('error-message');
const notesList = document.getElementById('notes-list');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');

let editingId = null;

async function apiRequest(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) {
    let message = 'Request failed';
    try {
      const body = await response.json();
      message = body.message || message;
    } catch (_error) {
      // Keep fallback message when response is not JSON.
    }
    throw new Error(message);
  }
  return response;
}

function getPriorityRank(priority) {
  if (priority === 'high') {
    return 3;
  }

  if (priority === 'medium') {
    return 2;
  }

  return 1;
}

async function fetchNotes(query = '', pinned = 'all', category = '', tag = '', priority = '') {
  const params = new URLSearchParams();
  if (query) {
    params.set('query', query);
  }

  if (pinned === 'true' || pinned === 'false') {
    params.set('pinned', pinned);
  }

  if (category) {
    params.set('category', category);
  }

  if (tag) {
    params.set('tag', tag);
  }

  if (priority) {
    params.set('priority', priority);
  }

  const path = params.toString() ? `/api/notes?${params}` : '/api/notes';
  const response = await apiRequest(path);
  return response.json();
}

function setError(message = '') {
  if (!message) {
    errorMessage.classList.add('hidden');
    errorMessage.textContent = '';
    return;
  }

  errorMessage.textContent = message;
  errorMessage.classList.remove('hidden');
}

function getEmptyState(query = '', pinned = 'all', category = '', tag = '', priority = '') {
  if (query) {
    return 'No notes match your search.';
  }

  if (tag) {
    return `No notes tagged "${tag}".`;
  }

  if (category) {
    return `No notes in "${category}" category.`;
  }

  if (pinned === 'true') {
    return 'No pinned notes yet.';
  }

  if (pinned === 'false') {
    return 'No unpinned notes yet.';
  }

  if (priority) {
    return `No ${priority} priority notes found.`;
  }

  return 'No notes yet.';
}

function renderNotes(notes, query = '', pinned = 'all', category = '', tag = '', priority = '') {
  notesList.innerHTML = '';

  if (notes.length === 0) {
    notesList.innerHTML = `<li>${getEmptyState(query, pinned, category, tag, priority)}</li>`;
    return;
  }

  notes
    .sort((a, b) => {
      const aPinned = a.pinned === true ? 1 : 0;
      const bPinned = b.pinned === true ? 1 : 0;
      if (bPinned !== aPinned) {
        return bPinned - aPinned;
      }
      const priorityDiff = getPriorityRank(b.priority) - getPriorityRank(a.priority);
      if (priorityDiff !== 0) {
        return priorityDiff;
      }
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    })
    .forEach((note) => {
      const li = document.createElement('li');
      li.className = `note-item${note.pinned ? ' note-item-pinned' : ''}`;
      const categoryLabel = note.category ? `<span class="category-badge">${note.category}</span>` : '';
      const priorityClass = `priority-${(note.priority || 'medium').toLowerCase()}`;
      const priorityLabel = `<span class="priority-badge ${priorityClass}">${(note.priority || 'medium').toUpperCase()}</span>`;
      const tagBadges = (note.tags || [])
        .map((item) => `<span class="tag-badge">#${item}</span>`)
        .join('');
      li.innerHTML = `
        <h3>${note.title}${priorityLabel}${note.pinned ? ' <span class="pin-badge">Pinned</span>' : ''}${categoryLabel}</h3>
        ${tagBadges ? `<div class="tag-list">${tagBadges}</div>` : ''}
        <p>${note.content}</p>
        <small>Updated: ${new Date(note.updatedAt).toLocaleString()}</small>
        <div class="note-actions">
          <button data-action="toggle-pin" data-id="${note.id}" class="pin-btn">${note.pinned ? 'Unpin' : 'Pin'}</button>
          <button data-action="edit" data-id="${note.id}" class="edit-btn">Edit</button>
          <button data-action="delete" data-id="${note.id}" class="delete-btn">Delete</button>
        </div>
      `;
      notesList.appendChild(li);
    });
}

function renderCategoryFilterOptions(notes) {
  const categories = Array.from(
    new Set(
      notes
        .map((note) => (note.category || '').trim())
        .filter(Boolean)
    )
  ).sort((a, b) => a.localeCompare(b));

  const currentValue = categoryFilterInput.value;
  categoryFilterInput.innerHTML = '<option value="">All categories</option>';

  categories.forEach((category) => {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    categoryFilterInput.appendChild(option);
  });

  if (categories.includes(currentValue)) {
    categoryFilterInput.value = currentValue;
  } else {
    categoryFilterInput.value = '';
  }
}

function renderTagFilterOptions(notes) {
  const tags = Array.from(
    new Set(
      notes.flatMap((note) => (note.tags || [])
        .map((tag) => tag.toString().trim())
        .filter(Boolean))
    )
  ).sort((a, b) => a.localeCompare(b));

  const currentValue = tagFilterInput.value;
  tagFilterInput.innerHTML = '<option value="">All tags</option>';

  tags.forEach((tag) => {
    const option = document.createElement('option');
    option.value = tag;
    option.textContent = tag;
    tagFilterInput.appendChild(option);
  });

  if (tags.includes(currentValue)) {
    tagFilterInput.value = currentValue;
  } else {
    tagFilterInput.value = '';
  }
}

async function loadNotes() {
  try {
    const query = searchInput.value.trim();
    const pinned = pinnedFilterInput.value;
    const category = categoryFilterInput.value.trim();
    const tag = tagFilterInput.value.trim();
    const priority = priorityFilterInput.value.trim();
    const [allNotes, notes] = await Promise.all([
      fetchNotes(),
      fetchNotes(query, pinned, category, tag, priority)
    ]);
    renderCategoryFilterOptions(allNotes);
    renderTagFilterOptions(allNotes);
    renderNotes(notes, query, pinned, category, tag, priority);
    setError();
  } catch (error) {
    setError(error.message || 'Failed to load notes');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    title: titleInput.value.trim(),
    content: contentInput.value.trim(),
    category: categoryInput.value.trim(),
    tags: tagsInput.value.trim(),
    priority: priorityInput.value
  };

  if (!payload.title || !payload.content) {
    return;
  }

  try {
    if (editingId) {
      await apiRequest(`/api/notes/${editingId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      await apiRequest('/api/notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    resetForm();
    await loadNotes();
    setError();
  } catch (error) {
    setError(error.message || 'Failed to save note');
  }
});

cancelBtn.addEventListener('click', () => {
  resetForm();
});

notesList.addEventListener('click', async (event) => {
  const button = event.target.closest('button');
  if (!button) {
    return;
  }

  const action = button.dataset.action;
  const id = Number(button.dataset.id);

  try {
    if (action === 'delete') {
      await apiRequest(`/api/notes/${id}`, { method: 'DELETE' });
      await loadNotes();
      setError();
      return;
    }

    if (action === 'toggle-pin') {
      await apiRequest(`/api/notes/${id}/pin`, { method: 'PATCH' });
      await loadNotes();
      setError();
      return;
    }

    if (action === 'edit') {
      const notes = await fetchNotes(
        searchInput.value.trim(),
        pinnedFilterInput.value,
        categoryFilterInput.value.trim(),
        tagFilterInput.value.trim(),
        priorityFilterInput.value.trim()
      );
      const note = notes.find((item) => item.id === id);
      if (!note) {
        return;
      }

      editingId = note.id;
      titleInput.value = note.title;
      contentInput.value = note.content;
      categoryInput.value = note.category || '';
      tagsInput.value = (note.tags || []).join(', ');
      priorityInput.value = note.priority || 'medium';
      submitBtn.textContent = 'Save changes';
      cancelBtn.classList.remove('hidden');
    }
  } catch (error) {
    setError(error.message || 'Failed to update notes');
  }
});

let searchTimeout;
searchInput.addEventListener('input', () => {
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    loadNotes();
  }, 200);
});

pinnedFilterInput.addEventListener('change', () => {
  loadNotes();
});

categoryFilterInput.addEventListener('change', () => {
  loadNotes();
});

tagFilterInput.addEventListener('change', () => {
  loadNotes();
});

priorityFilterInput.addEventListener('change', () => {
  loadNotes();
});

function resetForm() {
  editingId = null;
  form.reset();
  priorityInput.value = 'medium';
  submitBtn.textContent = 'Add note';
  cancelBtn.classList.add('hidden');
}

loadNotes();
