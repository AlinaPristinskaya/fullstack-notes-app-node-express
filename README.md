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
- `POST /api/notes`
- `PUT /api/notes/:id`
- `PATCH /api/notes/:id/pin`
- `DELETE /api/notes/:id`

## Deployment

Deploy on Render as a Web Service:

- Build command: `npm install`
- Start command: `npm start`
