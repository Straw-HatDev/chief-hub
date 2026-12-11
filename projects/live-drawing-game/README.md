# DoodleDash.io — Live Multiplayer 3D Drawing & Guessing Game

A complete 3D real-time multiplayer drawing and guessing browser game structured as two standalone folders ready for deployment across two repositories:

- `frontend/` — Static Vanilla HTML5 + CSS3 + JavaScript (Three.js + HTML5 2D Canvas + Socket.IO client via CDN) for **GitHub Pages**
- `backend/` — Node.js + Express + Socket.IO authoritative game server for **Render**

## Folder Structure

```text
Live Drawing Game/
├── README.md
├── backend/
│   ├── .gitignore
│   ├── README.md
│   ├── botDrawings.js
│   ├── package.json
│   ├── server.js
│   └── words.js
└── frontend/
    ├── .gitignore
    ├── README.md
    ├── client.js
    ├── drawpad.js
    ├── index.html
    ├── scene3d.js
    ├── style.css
    └── words.js
```

## How to Test Locally

### 1. Start the Backend (`/backend`)

Requires Node.js 18+:

```bash
cd backend
npm install
npm start
```

The backend runs on `http://localhost:3000` (health check available at `GET /` and `GET /health`).

### 2. Serve the Frontend (`/frontend`)

In a second terminal, serve `/frontend` with any static web server:

```bash
cd frontend
npx serve . -l 5500
# or with Python:
python -m http.server 5500
```

Open `http://localhost:5500` in your browser:

- **Single Player vs. Bots:** Click **Single Player vs. Bots** to play immediately against **Bot Leo** and **Bot Maya** (works even without the backend running).
- **Online Multiplayer (3–5 Players):** Open 3 browser tabs/windows at `http://localhost:5500`, create a room in Tab 1, join with the 4-letter room code in Tabs 2 & 3, and click **Start Game**.

## Deployment Guide

1. **Deploy `/backend` to Render:**
   - Push `backend/` to its own GitHub repository.
   - Create a Render **Web Service** with Build Command `npm install` and Start Command `npm start`.
   - Optionally set `CORS_ORIGIN` to your GitHub Pages origin (e.g., `https://username.github.io`).
2. **Deploy `/frontend` to GitHub Pages:**
   - Update `BACKEND_URL` at the top of `frontend/client.js` to your Render service URL.
   - Push `frontend/` to its own GitHub repository and enable GitHub Pages on the `main` branch root.
