## Rosetta Phone

Two-user chat app with tone-aware translation.

## Run Locally

1. Install dependencies

```bash
npm install
```

2. Start API server (terminal 1)

```bash
npm run api
```

3. Start Vite app (terminal 2)

```bash
npm run dev
```

4. Open the app in your browser and pick a user on the intro screen.

## Environment Variables

Frontend (`.env`):

```bash
VITE_API_BASE_URL=http://localhost:8787
```

Backend (shell env before `npm run api`):

```bash
GEMINI_API_KEY=your_key_here
PORT=8787
```

If `GEMINI_API_KEY` is not set, the API returns a safe placeholder translation.
