# Next.js notebook

Independent Next.js App Router example. Runtime dependencies are published npm
packages; no sibling examples, Express server or local Caminte checkout is needed.
Use the repository's Node 24 and lockfile. Commands run from the repository root:
`npm run next:seed`, `npm run next:dev`, `npm run next:build`, `npm run test:next`.

Read installed Next.js 16.5.2 docs before changing framework behavior. Cache
Components is not enabled. The page renders per request on the Node.js runtime;
await searchParams. Caminte/sqlite3 stay external and behind `server-only`.
Keep database access in lib/database.ts and mutations in app/actions.ts.
The global initialization Promise prevents duplicate schemas during hot reload.
The seed script explicitly disconnects; Next owns its HTTP process lifecycle.

Do not introduce a custom Express server, authentication system, shared package
or frontend dependency between the independent examples. Forms use Server Actions,
server-side input checks and parent-project checks. Test databases must be temporary.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
