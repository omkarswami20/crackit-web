# Crackit Web

React (Vite) frontend for Crackit, an interview practice platform where you write the code yourself.
It is intentionally thin: it only draws what the API returns. The API lives in the
[Crackit](https://github.com/omkarswami20/Crackit) repo.

## Run locally

```bash
npm install
cp .env.example .env     # set VITE_API_BASE if the API is not on http://localhost:7777
npm run dev              # http://localhost:5050
npm test                 # unit tests
npm run build            # production build into dist/
```

## Deploy (Vercel)

- Framework: Vite. Build command `npm run build`, output `dist`.
- Environment variable `VITE_API_BASE` = the deployed API URL, with no trailing slash.
- `vercel.json` rewrites every path to `index.html` so page refreshes work with React Router.
- Add the Vercel URL to `CORS_ORIGINS` on the API.
