# Full Stack Notes Application

Node.js + Express full stack notes app with CRUD operations and persistent storage in `data.json`.

## Features

- Create notes
- Read notes
- Update notes
- Delete notes
- Search notes by title/content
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
- `POST /api/notes`
- `PUT /api/notes/:id`
- `DELETE /api/notes/:id`

## Deployment

Deploy on Render as a Web Service:

- Build command: `npm install`
- Start command: `npm start`
