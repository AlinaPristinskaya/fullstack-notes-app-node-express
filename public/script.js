const form = document.getElementById('note-form');
const titleInput = document.getElementById('title');
const contentInput = document.getElementById('content');
const notesList = document.getElementById('notes-list');
const submitBtn = document.getElementById('submit-btn');
const cancelBtn = document.getElementById('cancel-btn');

let editingId = null;

async function fetchNotes() {
  const response = await fetch('/api/notes');
  return response.json();
}

function renderNotes(notes) {
  notesList.innerHTML = '';

  if (notes.length === 0) {
    notesList.innerHTML = '<li>No notes yet.</li>';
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
  const notes = await fetchNotes();
  renderNotes(notes);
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

  if (editingId) {
    await fetch(`/api/notes/${editingId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } else {
    await fetch('/api/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  }

  resetForm();
  loadNotes();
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

  if (action === 'delete') {
    await fetch(`/api/notes/${id}`, { method: 'DELETE' });
    loadNotes();
  }

  if (action === 'edit') {
    const notes = await fetchNotes();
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
});

function resetForm() {
  editingId = null;
  form.reset();
  submitBtn.textContent = 'Add note';
  cancelBtn.classList.add('hidden');
}

loadNotes();
