# Full Stack Notes Application

Node.js + Express full stack notes app with CRUD operations and persistent storage in `data.json`.

## Features

- Create notes
- Read notes
- Update notes
- Delete notes
- Search notes by title/content
- Pin and unpin important notes
- Filter notes by pinned state
- Organize notes with optional categories
- Filter notes by category
- Add comma-separated tags to notes
- Filter notes by tag
- Set note priority (high/medium/low)
- Filter notes by priority
- Mark notes as active/completed
- Filter notes by status
- Add optional due dates to notes
- Filter notes by due date (overdue/today/upcoming/no due date)
- Archive and restore notes
- Filter notes by archived state (active/archived/all)
- Sort notes (updated, created, title, priority)
- Sort notes by status (completed first) or due date
- Persistent storage via JSON file

## Tech Stack

- Node.js
- Express
- HTML/CSS/JavaScript

## Run Locally

```bash
npm install
npm run dev
```

Server runs at `http://localhost:3000`.

## API Endpoints

- `GET /api/notes`
- `GET /api/notes?query=keyword`
- `GET /api/notes?pinned=true|false`
- `GET /api/notes?category=Work`
- `GET /api/notes?tag=urgent`
- `GET /api/notes?priority=high|medium|low`
- `GET /api/notes?status=active|completed`
- `GET /api/notes?due=overdue|today|upcoming|none`
- `GET /api/notes?archived=true|false|all`
- `GET /api/notes?sort=updated_desc|updated_asc|created_desc|created_asc|priority_desc|status_desc|due_asc|title_asc|title_desc`
- `POST /api/notes`
- `PUT /api/notes/:id`
- `PATCH /api/notes/:id/pin`
- `PATCH /api/notes/:id/status`
- `PATCH /api/notes/:id/archive`
- `DELETE /api/notes/:id`

## Deployment

Deploy on Render as a Web Service:

- Build command: `npm install`
- Start command: `npm start`
