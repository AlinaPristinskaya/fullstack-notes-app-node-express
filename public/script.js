const form = document.getElementById('note-form');
const titleInput = document.getElementById('title');
const contentInput = document.getElementById('content');
const categoryInput = document.getElementById('category');
const tagsInput = document.getElementById('tags');
const dueDateInput = document.getElementById('due-date');
const priorityInput = document.getElementById('priority');
const searchInput = document.getElementById('search');
const pinnedFilterInput = document.getElementById('pinned-filter');
const categoryFilterInput = document.getElementById('category-filter');
const tagFilterInput = document.getElementById('tag-filter');
const priorityFilterInput = document.getElementById('priority-filter');
const statusFilterInput = document.getElementById('status-filter');
const dueFilterInput = document.getElementById('due-filter');
const archivedFilterInput = document.getElementById('archived-filter');
const sortInput = document.getElementById('sort');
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

async function fetchNotes(
  query = '',
  pinned = 'all',
  category = '',
  tag = '',
  priority = '',
  status = '',
  due = '',
  archived = 'false',
  sort = ''
) {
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

  if (status) {
    params.set('status', status);
  }

  if (due) {
    params.set('due', due);
  }

  if (archived) {
    params.set('archived', archived);
  }

  if (sort) {
    params.set('sort', sort);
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

function getEmptyState(
  query = '',
  pinned = 'all',
  category = '',
  tag = '',
  priority = '',
  status = '',
  due = '',
  archived = 'false'
) {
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

  if (status) {
    return `No ${status} notes found.`;
  }

  if (due === 'overdue') {
    return 'No overdue notes found.';
  }

  if (due === 'today') {
    return 'No notes due today.';
  }

  if (due === 'upcoming') {
    return 'No upcoming notes found.';
  }

  if (due === 'none') {
    return 'No notes without due dates.';
  }

  if (archived === 'true') {
    return 'No archived notes found.';
  }

  if (archived === 'false') {
    return 'No active notes found.';
  }

  return 'No notes yet.';
}

function formatDueDate(value) {
  if (!value) {
    return '';
  }
  const parsed = new Date(`${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return parsed.toLocaleDateString();
}

function getDueStateClass(value) {
  if (!value) {
    return '';
  }

  const today = new Date();
  const localToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const due = new Date(`${value}T00:00:00`);

  if (due < localToday) {
    return 'due-overdue';
  }

  if (due.getTime() === localToday.getTime()) {
    return 'due-today';
  }

  return 'due-upcoming';
}

function renderNotes(
  notes,
  query = '',
  pinned = 'all',
  category = '',
  tag = '',
  priority = '',
  status = '',
  due = '',
  archived = 'false'
) {
  notesList.innerHTML = '';

  if (notes.length === 0) {
    notesList.innerHTML = `<li>${getEmptyState(query, pinned, category, tag, priority, status, due, archived)}</li>`;
    return;
  }

  notes.forEach((note) => {
      const noteStatus = note.status === 'completed' ? 'completed' : 'active';
      const noteArchived = note.archived === true;
      const li = document.createElement('li');
      li.className = `note-item${note.pinned ? ' note-item-pinned' : ''}${noteStatus === 'completed' ? ' note-item-completed' : ''}${noteArchived ? ' note-item-archived' : ''}`;
      const categoryLabel = note.category ? `<span class="category-badge">${note.category}</span>` : '';
      const priorityClass = `priority-${(note.priority || 'medium').toLowerCase()}`;
      const priorityLabel = `<span class="priority-badge ${priorityClass}">${(note.priority || 'medium').toUpperCase()}</span>`;
      const statusLabel = noteStatus === 'completed'
        ? '<span class="status-badge status-completed">Completed</span>'
        : '<span class="status-badge status-active">Active</span>';
      const dueClass = getDueStateClass(note.dueDate);
      const dueLabel = note.dueDate
        ? `<span class="due-badge ${dueClass}">Due ${formatDueDate(note.dueDate)}</span>`
        : '';
      const archivedLabel = noteArchived
        ? '<span class="archived-badge">Archived</span>'
        : '';
      const tagBadges = (note.tags || [])
        .map((item) => `<span class="tag-badge">#${item}</span>`)
        .join('');
      li.innerHTML = `
        <h3>${note.title}${priorityLabel}${statusLabel}${dueLabel}${archivedLabel}${note.pinned ? ' <span class="pin-badge">Pinned</span>' : ''}${categoryLabel}</h3>
        ${tagBadges ? `<div class="tag-list">${tagBadges}</div>` : ''}
        <p>${note.content}</p>
        <small>Updated: ${new Date(note.updatedAt).toLocaleString()}</small>
        <div class="note-actions">
          <button data-action="toggle-archive" data-id="${note.id}" class="archive-btn">${noteArchived ? 'Restore' : 'Archive'}</button>
          <button data-action="toggle-status" data-id="${note.id}" class="status-btn">${noteStatus === 'completed' ? 'Reopen' : 'Complete'}</button>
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
    const status = statusFilterInput.value.trim();
    const due = dueFilterInput.value.trim();
    const archived = archivedFilterInput.value;
    const sort = sortInput.value;
    const [allNotes, notes] = await Promise.all([
      fetchNotes('', 'all', '', '', '', '', '', 'all', ''),
      fetchNotes(query, pinned, category, tag, priority, status, due, archived, sort)
    ]);
    renderCategoryFilterOptions(allNotes);
    renderTagFilterOptions(allNotes);
    renderNotes(notes, query, pinned, category, tag, priority, status, due, archived);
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
    dueDate: dueDateInput.value,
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

    if (action === 'toggle-status') {
      await apiRequest(`/api/notes/${id}/status`, { method: 'PATCH' });
      await loadNotes();
      setError();
      return;
    }

    if (action === 'toggle-archive') {
      await apiRequest(`/api/notes/${id}/archive`, { method: 'PATCH' });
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
        priorityFilterInput.value.trim(),
        statusFilterInput.value.trim(),
        dueFilterInput.value.trim(),
        'all',
        sortInput.value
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
      dueDateInput.value = note.dueDate || '';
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

statusFilterInput.addEventListener('change', () => {
  loadNotes();
});

dueFilterInput.addEventListener('change', () => {
  loadNotes();
});

archivedFilterInput.addEventListener('change', () => {
  loadNotes();
});

sortInput.addEventListener('change', () => {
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
