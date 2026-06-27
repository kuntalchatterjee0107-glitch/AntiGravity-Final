# Mental Wellness Tracker

> Full-stack app (Express backend + React frontend) for journaling and AI features.

## Overview

This repository contains a Node.js backend and a Vite + React frontend. The backend serves the API and the built frontend for production.

## Requirements

- Node.js 18+ and npm
- (Optional) Docker for containerized builds

## Quick start (local)

1. Install dependencies for root, backend and frontend:

```bash
npm run install:all
```

2. Run backend in dev mode:

```bash
npm run dev:backend
```

3. Run frontend in dev mode:

```bash
npm run dev:frontend
```

Open the frontend dev server (Vite) URL shown in the terminal.

## Production (Docker)

The root `Dockerfile` builds the frontend and runs the backend. To build and run:

```bash
docker build -t mental-wellness-tracker .
docker run -p 8080:8080 mental-wellness-tracker
```

The container exposes port `8080` by default and starts the backend which serves the built frontend.

## Project structure (key files)

- Backend: [backend](backend)
  - Start script: `npm start` runs `backend/src/server.js` — see [backend/src/server.js](backend/src/server.js)
  - App entry: [backend/src/app.js](backend/src/app.js)
  - Config: [backend/src/config/firebase.js](backend/src/config/firebase.js) and [backend/src/config/gemini.js](backend/src/config/gemini.js)
  - Routes: [backend/src/routes](backend/src/routes)

- Frontend: [frontend](frontend)
  - Dev/build: `npm run dev`, `npm run build` — see [frontend/package.json](frontend/package.json)
  - Source: [frontend/src](frontend/src)

## API Endpoints

The backend exposes API endpoints under `/api`:

- `/api/auth` — authentication routes ([backend/src/routes/authRoutes](backend/src/routes/authRoutes))
- `/api/journal` — journaling routes ([backend/src/routes/journalRoutes](backend/src/routes/journalRoutes))
- `/api/ai` — AI features ([backend/src/routes/aiRoutes](backend/src/routes/aiRoutes))

## Environment & Secrets

Create a `.env` file in the `backend` folder for runtime variables. Copy `backend/.env.example` as `backend/.env` and fill in:

- `PORT`
- `NODE_ENV`
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY`
- `GEMINI_API_KEY` or `GOOGLE_API_KEY`

The backend uses Firebase Admin and Google Gemini generative AI. Without valid credentials, it falls back to local mock mode for development and demo testing.

## Challenge alignment

This solution is built around a single persona: students preparing for high-stakes board and entrance exams (JEE, NEET, CAT, GATE, UPSC, Boards). It demonstrates:

- Ability to build a smart, dynamic assistant via the AI chat companion and journal analysis flow
- Logical decision making based on user context such as exam goal, study schedule, mood rating, and recent journal history
- Practical usability with accessible journaling, mood tracking, wellness insights, and personalized support messaging
- Clean code organization with separate frontend pages, service modules, controllers, routes, and config files

## Notes

- Dev convenience scripts are in the root `package.json` to forward commands to the subpackages.
- Frontend is served statically from `frontend/dist` in production by the backend.

## Where to look next

- Frontend pages: [frontend/src/pages](frontend/src/pages)
- Backend controllers and services: [backend/src/controllers](backend/src/controllers) and [backend/src/services](backend/src/services)

---

If you want, I can also:

- Add a sample `.env.example` in `backend`
- Add npm scripts to run frontend+backend concurrently
- Update `frontend/README.md` with a brief developer guide
