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
