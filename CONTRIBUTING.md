# Contributing

Use Node 24 and run npm commands at the repository root. Each example is an
npm workspace; it does not depend on other CaminteJS repositories being present.

```bash
npm ci
npm run setup
npm run db:seed
npm run dev
```

Before submitting changes:

```bash
npm run check
npm test
npx playwright install chromium
npm run test:ui
npm run test:next
npm run test:vue
```

The browser suite builds the client itself. It starts an isolated Express
application and seeds temporary SQLite data on port 3101, rather than touching
the developer's `.env` or database. API tests also use temporary SQLite files
and verify server shutdown without forcing successful processes to exit.

For Next.js, run `npm run next:seed` and `npm run next:dev` instead of starting
Express/Vite. `test:next` builds the Next application and runs real Next CLI
processes on ports 3201/3202 with temporary SQLite databases. Tests never use
the example's local data. `npm run check` covers the frontend workspaces.

For Vue, run root `setup` and `db:seed`, then `npm run vue:dev`. Its production
build is served by `npm run vue:start`. `test:vue` verifies the actual Vue startup
script on port 3103 and the Vite proxy on ephemeral ports, using temporary data.
`npm run check` also runs vue-tsc and ESLint on Vue single-file components.

Keep the example focused on how to use Caminte: prefer straightforward model,
route and component code. Explain setup and lifecycle decisions in the example's
README. Test a new adapter or framework before listing it as supported. Avoid
cross-framework shared packages until there is a concrete need.

Use published dependencies by default. Local tarball overrides are a separate
diagnostic mode: record them explicitly and restore the normal manifest/lockfile
before claiming the documented installation works. Never commit `.env`, local
databases, node_modules, browser traces or generated build output.
