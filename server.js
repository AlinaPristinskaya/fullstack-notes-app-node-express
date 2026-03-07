const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

async function readNotes() {
  const raw = await fs.readFile(DATA_FILE, 'utf-8');
  return JSON.parse(raw || '[]');
}

async function writeNotes(notes) {
  await fs.writeFile(DATA_FILE, JSON.stringify(notes, null, 2));
}

function createId() {
  return Date.now();
}

function normalizeCategory(value) {
  return (value || '').toString().trim();
}

function normalizeTags(value) {
  const source = Array.isArray(value) ? value : (value || '').toString().split(',');
  return Array.from(
    new Set(
      source
        .map((tag) => tag.toString().trim())
        .filter(Boolean)
    )
  );
}

function normalizePriority(value) {
  const normalized = (value || '').toString().trim().toLowerCase();
  if (normalized === 'high' || normalized === 'medium' || normalized === 'low') {
    return normalized;
  }
  return 'medium';
}

app.get('/api/notes', async (req, res) => {
  try {
    const notes = await readNotes();
    const query = (req.query.query || '').toString().trim().toLowerCase();
    const pinned = (req.query.pinned || '').toString().trim().toLowerCase();
    const category = normalizeCategory(req.query.category).toLowerCase();
    const tag = (req.query.tag || '').toString().trim().toLowerCase();
    const priority = normalizePriority(req.query.priority);
    const hasPriorityFilter = req.query.priority !== undefined;

    let filteredNotes = notes;

    if (query) {
      filteredNotes = filteredNotes.filter((note) => {
        const title = (note.title || '').toLowerCase();
        const content = (note.content || '').toLowerCase();
        return title.includes(query) || content.includes(query);
      });
    }

    if (pinned === 'true') {
      filteredNotes = filteredNotes.filter((note) => note.pinned === true);
    }

    if (pinned === 'false') {
      filteredNotes = filteredNotes.filter((note) => note.pinned !== true);
    }

    if (category) {
      filteredNotes = filteredNotes.filter(
        (note) => normalizeCategory(note.category).toLowerCase() === category
      );
    }

    if (tag) {
      filteredNotes = filteredNotes.filter((note) =>
        normalizeTags(note.tags).some((item) => item.toLowerCase() === tag)
      );
    }

    if (hasPriorityFilter) {
      filteredNotes = filteredNotes.filter(
        (note) => normalizePriority(note.priority) === priority
      );
    }

    return res.json(filteredNotes);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to read notes' });
  }
});

app.post('/api/notes', async (req, res) => {
  try {
    const { title, content, category, tags, priority } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const notes = await readNotes();
    const now = new Date().toISOString();
    const newNote = {
      id: createId(),
      title: title.trim(),
      content: content.trim(),
      category: normalizeCategory(category),
      tags: normalizeTags(tags),
      priority: normalizePriority(priority),
      pinned: false,
      createdAt: now,
      updatedAt: now
    };

    notes.push(newNote);
    await writeNotes(notes);
    return res.status(201).json(newNote);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create note' });
  }
});

app.put('/api/notes/:id', async (req, res) => {
  try {
    const noteId = Number(req.params.id);
    const { title, content, category, tags, priority } = req.body;

    if (!title || !content) {
      return res.status(400).json({ message: 'Title and content are required' });
    }

    const notes = await readNotes();
    const index = notes.findIndex((note) => note.id === noteId);

    if (index === -1) {
      return res.status(404).json({ message: 'Note not found' });
    }

    notes[index] = {
      ...notes[index],
      title: title.trim(),
      content: content.trim(),
      category: normalizeCategory(category),
      tags: normalizeTags(tags),
      priority: normalizePriority(priority),
      updatedAt: new Date().toISOString()
    };

    await writeNotes(notes);
    return res.json(notes[index]);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update note' });
  }
});

app.patch('/api/notes/:id/pin', async (req, res) => {
  try {
    const noteId = Number(req.params.id);
    const notes = await readNotes();
    const index = notes.findIndex((note) => note.id === noteId);

    if (index === -1) {
      return res.status(404).json({ message: 'Note not found' });
    }

    notes[index] = {
      ...notes[index],
      pinned: !notes[index].pinned,
      updatedAt: new Date().toISOString()
    };

    await writeNotes(notes);
    return res.json(notes[index]);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to pin note' });
  }
});

app.delete('/api/notes/:id', async (req, res) => {
  try {
    const noteId = Number(req.params.id);
    const notes = await readNotes();
    const filtered = notes.filter((note) => note.id !== noteId);

    if (filtered.length === notes.length) {
      return res.status(404).json({ message: 'Note not found' });
    }

    await writeNotes(filtered);
    return res.status(204).send();
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete note' });
  }
});

app.get(/.*/, (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
