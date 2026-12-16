# Crackit Web: next steps (handoff)

Written: 2026-12-17 (end of day). Read `docs/STATUS.md` first. The API repo has the full plan and the owner's rules: https://github.com/omkarswami20/Crackit (`docs/NEXT_STEPS.md`).

## Pending, in order

### 1. Unblock login on the live site
The site https://crackit-web-alpha.vercel.app shows "Cannot reach the server" at login because the API does not allow its origin yet. That is the browser blocking the response (CORS), not a frontend bug.

On Render, open the `crackit-api` service, Environment, and set `CORS_ORIGINS` to (no spaces, no trailing slash):

```
https://crackit-web-alpha.vercel.app,http://localhost:5050,http://127.0.0.1:5050
```

Save, wait until Live, then log in again. Verify the header with:

```
curl -i -X OPTIONS -H "Origin: https://crackit-web-alpha.vercel.app" -H "Access-Control-Request-Method: POST" https://crackit-api-txea.onrender.com/api/v1/auth/login
```

It must include `access-control-allow-origin: https://crackit-web-alpha.vercel.app`.

### 2. Check the live site
Register or log in, open a track and a coding question, press Run tests and Submit, rate a flashcard, open the Today page. The first request can take up to a minute while Render wakes up.

### 3. Rotate secrets shared in chat
Turso token, `JWT_SECRET` and account passwords were pasted in chat earlier. Rotate them (steps in the API repo's `docs/NEXT_STEPS.md`). The frontend itself holds no secrets: its only setting is the public API URL.

### 4. Study, do not build
Layoffs may start around 2027-01-01. Use the app daily and start applying. New features come after an offer.

## Rules (the owner's)

1. Ask before building anything.
2. Never commit, push or deploy without asking.
3. Never expose secrets. Never print `.env` files.
4. Do not invent features.
5. Every change needs a test.

## How to run

```
npm install
npm run dev      # http://localhost:5050, API from .env (VITE_API_BASE)
npm test
npm run build    # dist/
```

`.env` (git-ignored) contains `VITE_API_BASE=https://crackit-api-txea.onrender.com` to use the live API, or `http://localhost:7777` for a local API. Vitest also loads `.env`, so tests must not depend on the API URL (the fake server ignores the origin).

## Deploy (Vercel)

- Project imported from `omkarswami20/crackit-web`, root directory `./`, preset Vite, build `npm run build`, output `dist`.
- Environment variable `VITE_API_BASE` = the Render URL, no trailing slash. Vite bakes it in at build time, so changing it needs a redeploy.
- `vercel.json` rewrites every path to `index.html` so refreshing a page works.
- Pushing to `main` deploys automatically.

## Gotchas

- Files use CRLF in the working copy. Scripted multi-line edits need `\r\n` normalized first.
- Never use a root `.gitignore` rule like `lib/` in the old monorepo: it once hid `src/lib/`. This repo's `.gitignore` is `node_modules/`, `dist/`, `.env`, `.env.*` (but `.env.example` is kept), `*.log`.
- The frontend was split from the monorepo with `git subtree split`, so the first commits are the old history.
- Vite on port 5050 uses `strictPort`: if 5050 is busy, the dev server refuses to start.
- To drive the app in a real browser for screenshots, `puppeteer-core` with the installed Chrome worked well (install it outside the repo).
