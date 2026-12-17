# ReleaseKit

ReleaseKit is an AI-powered YouTube Release Assistant for a creative music and film studio.

This repository contains the initial project setup with independent `frontend` (React + Vite + Tailwind CSS) and `backend` (Node.js + Express) applications.

## Project Structure

```text
.
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   └── env.js                     # Loads backend/.env regardless of cwd
│   │   ├── routes/
│   │   │   ├── generate.routes.js         # POST /api/generate endpoint
│   │   │   └── health.routes.js           # GET /api/health endpoint
│   │   ├── services/
│   │   │   └── nvidia.service.js          # NVIDIA NIM chat completions integration
│   │   ├── utils/
│   │   │   └── validateGenerateRequest.js # Request payload validation
│   │   └── server.js                      # Express server entry point
│   ├── .env.example               # Example backend environment variables
│   ├── .gitignore
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx                # Root React component
│   │   ├── index.css              # Tailwind CSS entry point
│   │   └── main.jsx               # React DOM mount point
│   ├── .env.example               # Example frontend environment variables
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js             # Vite + React + Tailwind plugin config
├── .gitignore
├── package.json                   # Root convenience scripts
└── README.md
```

## Prerequisites

- Node.js (v18+ recommended; tested on Node v24)
- npm

## Installation

Install dependencies for both applications independently (from the root folder):

```bash
npm run install:backend
npm run install:frontend
```

Or inside each folder directly:

```bash
cd backend && npm install
cd ../frontend && npm install
```

## Environment Setup

1. Backend: copy `backend/.env.example` to `backend/.env` and update values as needed:
   - `PORT=5000`
   - `CLIENT_URL=http://localhost:5173`
   - `NVIDIA_API_KEY=your_nvidia_api_key_here`
   - `NVIDIA_MODEL=nvidia/nemotron-3.5-lightning-30b-a3b`
2. Frontend (optional for now): copy `frontend/.env.example` to `frontend/.env`:
   - `VITE_API_URL=http://localhost:5000`

Never commit `.env` files or API keys.

## Running the Applications

Both applications can run independently in separate terminals.

### Start the Backend

From `backend/`:

```bash
npm run dev     # Development with nodemon auto-reload
# or
npm start       # Standard node execution
```

Or from the root directory:

```bash
npm run dev:backend
```

### Start the Frontend

From `frontend/`:

```bash
npm run dev
```

Or from the root directory:

```bash
npm run dev:frontend
```

## Testing the Endpoints

### Health Check

With the backend running on port `5000`, open or request:

```bash
curl http://localhost:5000/api/health
```

Expected response (`200 OK`):

```json
{
  "status": "ok",
  "service": "releasekit-backend",
  "timestamp": "2026-12-17T00:00:00.000Z"
}
```

### Generate Release Metadata

```bash
curl -X POST http://localhost:5000/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "mediaType": "song",
    "topic": "A nostalgic indie song about childhood memories",
    "mood": "Nostalgic",
    "language": "English",
    "style": "creative"
  }'
```
