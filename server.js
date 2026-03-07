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

function normalizeStatus(value) {
  const normalized = (value || '').toString().trim().toLowerCase();
  if (normalized === 'completed') {
    return 'completed';
  }
  return 'active';
}

function normalizeDueDate(value) {
  const normalized = (value || '').toString().trim();
  if (!normalized) {
    return '';
  }

  const dateOnlyPattern = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateOnlyPattern.test(normalized)) {
    return '';
  }

  return normalized;
}

function normalizeDueFilter(value) {
  const normalized = (value || '').toString().trim().toLowerCase();
  const supported = new Set(['overdue', 'today', 'upcoming', 'none']);
  if (supported.has(normalized)) {
    return normalized;
  }
  return '';
}

function normalizeArchivedFilter(value) {
  const normalized = (value || '').toString().trim().toLowerCase();
  if (normalized === 'true' || normalized === 'false' || normalized === 'all') {
    return normalized;
  }
  return '';
}

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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

function normalizeSort(value) {
  const normalized = (value || '').toString().trim().toLowerCase();
  const supported = new Set([
    'updated_desc',
    'updated_asc',
    'created_desc',
    'created_asc',
    'title_asc',
    'title_desc',
    'priority_desc',
    'status_desc',
    'due_asc'
  ]);

  if (supported.has(normalized)) {
    return normalized;
  }

  return 'updated_desc';
}

app.get('/api/notes', async (req, res) => {
  try {
    const notes = await readNotes();
    const query = (req.query.query || '').toString().trim().toLowerCase();
    const pinned = (req.query.pinned || '').toString().trim().toLowerCase();
    const category = normalizeCategory(req.query.category).toLowerCase();
    const tag = (req.query.tag || '').toString().trim().toLowerCase();
    const priority = normalizePriority(req.query.priority);
    const status = normalizeStatus(req.query.status);
    const due = normalizeDueFilter(req.query.due);
    const archived = normalizeArchivedFilter(req.query.archived);
    const sort = normalizeSort(req.query.sort);
    const hasPriorityFilter = req.query.priority !== undefined;
    const hasStatusFilter = req.query.status !== undefined;
    const hasDueFilter = req.query.due !== undefined;
    const hasArchivedFilter = req.query.archived !== undefined;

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

    if (hasStatusFilter) {
      filteredNotes = filteredNotes.filter(
        (note) => normalizeStatus(note.status) === status
      );
    }

    if (hasDueFilter) {
      const today = getTodayDateString();
      filteredNotes = filteredNotes.filter((note) => {
        const dueDate = normalizeDueDate(note.dueDate);

        if (due === 'none') {
          return !dueDate;
        }

        if (!dueDate) {
          return false;
        }

        if (due === 'overdue') {
          return dueDate < today;
        }

        if (due === 'today') {
          return dueDate === today;
        }

        if (due === 'upcoming') {
          return dueDate > today;
        }

        return true;
      });
    }

    if (hasArchivedFilter) {
      if (archived === 'true') {
        filteredNotes = filteredNotes.filter((note) => note.archived === true);
      }

      if (archived === 'false') {
        filteredNotes = filteredNotes.filter((note) => note.archived !== true);
      }
    } else {
      filteredNotes = filteredNotes.filter((note) => note.archived !== true);
    }

    filteredNotes = [...filteredNotes].sort((a, b) => {
      if (sort === 'updated_asc') {
        return new Date(a.updatedAt) - new Date(b.updatedAt);
      }

      if (sort === 'created_desc') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }

      if (sort === 'created_asc') {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }

      if (sort === 'title_asc') {
        return (a.title || '').localeCompare(b.title || '');
      }

      if (sort === 'title_desc') {
        return (b.title || '').localeCompare(a.title || '');
      }

      if (sort === 'priority_desc') {
        const priorityDiff =
          getPriorityRank(normalizePriority(b.priority)) - getPriorityRank(normalizePriority(a.priority));
        if (priorityDiff !== 0) {
          return priorityDiff;
        }
      }

      if (sort === 'status_desc') {
        const statusDiff =
          (normalizeStatus(b.status) === 'completed') - (normalizeStatus(a.status) === 'completed');
        if (statusDiff !== 0) {
          return statusDiff;
        }
      }

      if (sort === 'due_asc') {
        const aDue = normalizeDueDate(a.dueDate);
        const bDue = normalizeDueDate(b.dueDate);

        if (aDue && bDue && aDue !== bDue) {
          return aDue.localeCompare(bDue);
        }

        if (!aDue && bDue) {
          return 1;
        }

        if (aDue && !bDue) {
          return -1;
        }
      }

      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

    return res.json(filteredNotes);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to read notes' });
  }
});

app.post('/api/notes', async (req, res) => {
  try {
    const { title, content, category, tags, priority, dueDate } = req.body;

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
      dueDate: normalizeDueDate(dueDate),
      status: 'active',
      pinned: false,
      archived: false,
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
    const { title, content, category, tags, priority, dueDate } = req.body;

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
      dueDate: normalizeDueDate(dueDate),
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

app.patch('/api/notes/:id/status', async (req, res) => {
  try {
    const noteId = Number(req.params.id);
    const notes = await readNotes();
    const index = notes.findIndex((note) => note.id === noteId);

    if (index === -1) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const nextStatus = normalizeStatus(notes[index].status) === 'completed'
      ? 'active'
      : 'completed';

    notes[index] = {
      ...notes[index],
      status: nextStatus,
      updatedAt: new Date().toISOString()
    };

    await writeNotes(notes);
    return res.json(notes[index]);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update note status' });
  }
});

app.patch('/api/notes/:id/archive', async (req, res) => {
  try {
    const noteId = Number(req.params.id);
    const notes = await readNotes();
    const index = notes.findIndex((note) => note.id === noteId);

    if (index === -1) {
      return res.status(404).json({ message: 'Note not found' });
    }

    const nextArchived = notes[index].archived !== true;

    notes[index] = {
      ...notes[index],
      archived: nextArchived,
      updatedAt: new Date().toISOString()
    };

    await writeNotes(notes);
    return res.json(notes[index]);
  } catch (error) {
    return res.status(500).json({ message: 'Failed to archive note' });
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
