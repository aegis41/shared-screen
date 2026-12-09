# Shared Screen

Pick two actors and see their shared filmography as a Venn diagram. Data from TMDB.

## Develop

Requires Node 22+.

```sh
npm install
npm run dev
```

## Scripts

| Script                 | What it does                   |
| ---------------------- | ------------------------------ |
| `npm run dev`          | Start the Vite dev server      |
| `npm run build`        | Type check and build to `dist` |
| `npm run lint`         | ESLint                         |
| `npm run format`       | Format with Prettier           |
| `npm run format:check` | Check formatting (used in CI)  |
| `npm run typecheck`    | TypeScript check               |
| `npm test`             | Run Vitest once                |

CI (GitHub Actions) runs lint, format check, type check, tests and build on every PR.

## TMDB proxy

The browser never talks to TMDB directly. It calls `/api/tmdb?path=<tmdb path>&<params>`, a Vercel function (`api/tmdb.ts`) that:

- only allows `/search/person`, `/person/{id}/combined_credits`, `/movie/{id}/credits` and `/tv/{id}/aggregate_credits`
- keeps the TMDB token server side (`TMDB_TOKEN` env var)
- caches each successful answer in Upstash Redis for 7 days (`x-cache: HIT` or `MISS` header)

To run it locally, install the Vercel CLI, copy `.env.example` to `.env.local`, fill in the values, and run `vercel dev`.
