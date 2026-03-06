const form = document.getElementById('note-form');
const titleInput = document.getElementById('title');
const contentInput = document.getElementById('content');
const searchInput = document.getElementById('search');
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

async function fetchNotes(query = '') {
  const params = new URLSearchParams();
  if (query) {
    params.set('query', query);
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

function renderNotes(notes, query = '') {
  notesList.innerHTML = '';

  if (notes.length === 0) {
    notesList.innerHTML = query
      ? '<li>No notes match your search.</li>'
      : '<li>No notes yet.</li>';
    return;
  }

  notes
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .forEach((note) => {
      const li = document.createElement('li');
      li.className = 'note-item';
      li.innerHTML = `
        <h3>${note.title}</h3>
        <p>${note.content}</p>
        <small>Updated: ${new Date(note.updatedAt).toLocaleString()}</small>
        <div class="note-actions">
          <button data-action="edit" data-id="${note.id}">Edit</button>
          <button data-action="delete" data-id="${note.id}">Delete</button>
        </div>
      `;
      notesList.appendChild(li);
    });
}

async function loadNotes() {
  try {
    const query = searchInput.value.trim();
    const notes = await fetchNotes(query);
    renderNotes(notes, query);
    setError();
  } catch (error) {
    setError(error.message || 'Failed to load notes');
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    title: titleInput.value.trim(),
    content: contentInput.value.trim()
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
    }

    if (action === 'edit') {
      const notes = await fetchNotes(searchInput.value.trim());
      const note = notes.find((item) => item.id === id);
      if (!note) {
        return;
      }

      editingId = note.id;
      titleInput.value = note.title;
      contentInput.value = note.content;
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

function resetForm() {
  editingId = null;
  form.reset();
  submitBtn.textContent = 'Add note';
  cancelBtn.classList.add('hidden');
}

loadNotes();
