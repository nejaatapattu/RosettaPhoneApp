## Rosetta Phone

Two-user chat app with tone-aware translation.

## What The App Does

Rosetta Phone is a messaging app for two users who may prefer different languages or communication styles.

The core flow is:

1. A user creates an account or signs in.
2. The app restores the active session and routes the user into chat.
3. The user selects a contact, sends a message, and the backend returns a translated version.
4. The recipient can view the translated message, switch back to the original text, and react to messages.
5. Each user can choose their preferred input language in settings.

## Project Walkthrough


- `src/App.tsx`: Top-level routing. It decides which pages are public, which pages require login, and where users get redirected.
- `src/context/SessionContext.tsx`: Shared authentication state. It connects the app to Firebase Auth and exposes `login`, `register`, and `logout`.
- `src/components/Login.tsx`: Sign-in form and error handling for returning users.
- `src/components/Register.tsx`: Account creation flow, including username validation.
- `src/components/ChatApp.tsx`: Main chat shell with contacts, active conversation selection, and navigation to settings.
- `src/components/Chat.tsx`: Loads messages, sends new messages, polls for updates, and toggles between original and translated text.
- `src/components/MessageBubble.tsx`: Renders each message, reactions, and optional explanation details.
- `src/components/Settings.tsx`: Lets the user change their preferred language.
- `src/services/api.ts`: Central place for frontend API calls.
- `src/services/firebase.ts`: Firebase initialization for authentication.

## Simple Non-Technical Explanation

This app lets two people message each other even if they are more comfortable with different languages. A message is written once, translated for the other person, and displayed inside a normal chat interface with reactions and profile settings.

## AI-Assisted Development


- AI helped draft part of the authentication flow and some UI styling structure.
- The generated output was used as a starting point, not accepted blindly.
- Final changes still required manual review, adjustment, and testing to fit the app's routing, validation, naming, and Firebase session behavior.

Examples:

- `src/App.tsx` for protected routes and redirects
- `src/context/SessionContext.tsx` for shared auth state
- `src/components/Login.tsx` and `src/components/Register.tsx` for form flow
- `src/components/Auth.css` for the auth screen styling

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

## Translation Test Coverage

The translation flow now has isolated frontend tests for:

1. `MessageBubble` translation rendering, explanation toggling, and manual translation editing.
2. `Chat` defaults for incoming vs outgoing translated text.
3. Safe fallback behavior when translation requests fail.

## Why These Tests Are Safe

- They use `Vitest` with `jsdom`, so they run in a simulated browser instead of against your live app session.
- API calls are fully mocked inside the tests, so they do not contact Gemini, Firebase, or the local backend.
- The production translation code is not swapped out or rewritten for testing; the test runner is configured separately through `vite.config.ts`.
- Cleanup runs after every test to prevent leaked state, timers, or DOM nodes between cases.

## Run The Tests

```bash
npm test
```

For interactive watch mode:

```bash
npm run test:watch
```

## Environment Variables

Frontend for local development (`.env`):

```bash
VITE_API_BASE_URL=http://localhost:8787
```

Backend for local development (shell env before `npm run api`):

```bash
GEMINI_API_KEY=your_key_here
PORT=8787
```

If `GEMINI_API_KEY` is not set, the API returns a safe placeholder translation.

## Deploy To Vercel

The app is configured as a Vite frontend with Firestore persistence and a
Vercel API function for translation. For Vercel, leave `VITE_API_BASE_URL`
unset so the browser calls the same-origin `/api/translate` route.

Set these Vercel environment variables:

```bash
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
GEMINI_API_KEY=your_gemini_key
```

Firebase setup:

1. Enable Firebase Authentication with email/password sign-in.
2. Enable Firestore Database.
3. Add Firestore rules for signed-in users:

```js
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null;
    }

    match /messages/{messageId} {
      allow read, write: if request.auth != null;
    }
  }
}
```

Use the default Vercel Vite settings:

```bash
npm run build
dist
```
