# Crackit Web: project status

Last updated: 2026-12-18. This is the React frontend. The API lives in https://github.com/omkarswami20/Crackit (see its `docs/`).

## Live

- Site: https://crackit-web-alpha.vercel.app (Vercel, auto-deploys from `main`).
- It calls the API at `https://crackit-api-txea.onrender.com` (set through `VITE_API_BASE` in Vercel).
- Login works (CORS is fixed).

## Stack

React 19, Vite, React Router, CodeMirror (`@uiw/react-codemirror`), **Redux Toolkit with RTK Query**, Vitest with jsdom. Plain JavaScript. No animation library.

## Architecture

The frontend is deliberately thin: it only draws what the API returns. Content, rules, auth and grading live in the API.

```
src/
  api/
    client.js        low level fetch client: bearer token, one shared token refresh on a 401, slow-server event, ApiError
    index.js         creates the client from VITE_API_BASE
    apiSlice.js      RTK Query: every endpoint as a hook; transformResponse calls a parser; tags refresh progress
    parsers/         map raw API responses to safe shapes (defaults for missing fields)
  store.js           Redux store (makeStore for tests)
  context/           AuthContext (session in localStorage, clears the RTK cache on login and logout), ThemeContext
  components/        Layout, QuestionList (paging, filters), CodeEditor, TestResults, Confetti, ui helpers
  pages/             Dashboard, Today, Track, Topic and Practice (grouped by track and topic), Question, Login
  lib/               markdown renderer, deepEqual, meta
  workers/           runner.worker.js: "Run tests" runs in a browser Web Worker
  styles.css         design tokens (one accent, neutral surfaces), layout. Fonts: Inter and JetBrains Mono, bundled via @fontsource
```

### Data flow
- Components use RTK Query hooks (`useGetTracksQuery`, `useReviewMutation`, ...). Nothing calls `fetch` directly.
- `apiSlice.js` uses a custom `baseQuery` that calls the old, tested `client.request`, so the token refresh mutex and the "Waking up the server" banner are unchanged. Errors come back as plain `{ status, message, details }`.
- Rating a card or submitting code invalidates the `Progress` tag, so the daily plan and progress summary refetch on their own.
- Logging in or out resets the whole cache, so one user never sees another user's data.

### UI
- Flat, neutral design with one solid accent. No gradients, glass, aurora background or decorative animation (the old look was called dated in feedback). The only motion is a short page fade; `prefers-reduced-motion` turns it off. Confetti still plays when a submit passes every test.
- Light and dark themes (saved in `localStorage`, applied before first paint in `index.html`).
- **Practice pages** (`/practice/concept`, `/flashcard`, `/coding`) are grouped: a section per track, a card per topic with the count for that type. Cards link to `/track/:slug/:topic?type=...`, which opens the topic already filtered. A toggle ("All in one list") gives the flat paged list.
- **Theory answers** (`InterviewAnswer.jsx`) show, in order: Say this in the interview (with Copy), Samjho (Hinglish), Basics you should know, Example, They will ask next (accordion), Avoid saying, and a collapsed Deep dive. Flashcards show the spoken answer and Hinglish only. If the API returns no `interview` block (older content), the page falls back to the old answer layout (`parseAnswer` returns `interview: null`).

## Tests

50 pass (`npm test`): client and token refresh (13), RTK Query slice, caching and tag invalidation, parsers (including the answer parser), screens (QuestionList paging and filters, Dashboard, grouped Practice page), InterviewAnswer layout, effects (confetti, loading).

## Not done

- Per-question status (solved, learning) in question lists.
- Frontend tests for the Today page rating buttons and the full Submit flow in the UI (the API behaviour is covered).
- Mobile layout check of the new design (only desktop screenshots were reviewed; there are breakpoints).
- Code splitting for the CodeMirror chunk is already lazy; the main bundle is about 120 kB gzipped.
