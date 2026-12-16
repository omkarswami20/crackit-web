# Crackit Web: project status

Last updated: 2026-12-17. This is the React frontend. The API lives in https://github.com/omkarswami20/Crackit (see its `docs/`).

## Live

- Site: https://crackit-web-alpha.vercel.app (Vercel, auto-deploys from `main`).
- It calls the API at `https://crackit-api-txea.onrender.com` (set through `VITE_API_BASE` in Vercel).
- **Login on the live site is blocked until `CORS_ORIGINS` on Render includes the Vercel URL.** See `docs/NEXT_STEPS.md`.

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
  pages/             Dashboard, Today, Track, Topic/Practice lists, Question, Login
  lib/               markdown renderer, deepEqual, meta, spotlight (cursor glow)
  workers/           runner.worker.js: "Run tests" runs in a browser Web Worker
  styles.css         design tokens, aurora background, animations
```

### Data flow
- Components use RTK Query hooks (`useGetTracksQuery`, `useReviewMutation`, ...). Nothing calls `fetch` directly.
- `apiSlice.js` uses a custom `baseQuery` that calls the old, tested `client.request`, so the token refresh mutex and the "Waking up the server" banner are unchanged. Errors come back as plain `{ status, message, details }`.
- Rating a card or submitting code invalidates the `Progress` tag, so the daily plan and progress summary refetch on their own.
- Logging in or out resets the whole cache, so one user never sees another user's data.

### UI
- Pure CSS animations: aurora background, glass cards, cursor spotlight, page transitions, staggered entrances, skeleton loaders, button shine, confetti when a submit passes every test. `prefers-reduced-motion` turns them all off.
- Light and dark themes (saved in `localStorage`, applied before first paint in `index.html`).

## Tests

46 pass (`npm test`): client and token refresh (13), RTK Query slice, caching and tag invalidation, parsers, screens (QuestionList paging and filters, Dashboard), effects (spotlight, confetti, loading).

## Not done

- Per-question status (solved, learning) in question lists.
- Frontend tests for the Today page rating buttons and the full Submit flow in the UI (the API behaviour is covered).
- Mobile layout check of the refreshed design (only desktop screenshots were reviewed).
- Code splitting for the CodeMirror chunk is already lazy; the main bundle is about 120 kB gzipped.
