# CaminteJS examples

This is an independent npm workspace. Use Node 24 (`.nvmrc`) and run commands
from this repository, without sibling checkouts or globally installed CLIs.

- `examples/express-api`: CommonJS Express 5 API, Caminte models and SQLite sessions.
- `examples/react-vite`: React and TypeScript client. Database access stays on the server.
- `examples/vue-vite`: Vue Composition API and TypeScript client for the same Express API.
- `examples/nextjs`: independent Next.js App Router notebook with server-side Caminte.
- `docs/recipes`: commands for the two distinct CLIs, `caminte` and `cjs-rest`.

Run `npm ci`, `npm run setup`, `npm run db:seed`, then `npm run dev`.
`npm run check`, `npm test`, `npm run build` and `npm run test:ui` verify changes.
The UI suite needs Chromium (`npx playwright install chromium`).
For Next.js use `npm run next:seed`, `npm run next:dev` and `npm run test:next`.
Read `examples/nextjs/AGENTS.md` before changing the Next example.
For Vue use `npm run vue:dev`, `npm run vue:build`, `npm run vue:start` and
`npm run test:vue`. Read `examples/vue-vite/AGENTS.md` before changing it.

Use published dependencies and the lockfile. Local core/store overrides are a
separate diagnostic mode and must never be reported as a normal installation.
Tests use temporary databases, close HTTP servers and release both ORM and
session-store resources. Never run destructive migrations against user data.
Keep examples readable; avoid shared framework abstractions and unrelated features.
