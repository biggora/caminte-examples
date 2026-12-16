# CaminteJS examples

[![GitHub Actions](https://github.com/biggora/caminte-examples/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/biggora/caminte-examples/actions/workflows/ci.yml)
[![Node.js >=24](https://img.shields.io/badge/Node.js-%3E%3D24-339933?logo=nodedotjs&logoColor=white)](.nvmrc)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Small, runnable applications for the [CaminteJS](https://github.com/biggora/caminte)
ecosystem. Start with a project notebook: create projects, add tasks, mark them
done, and keep your data between restarts.

![The project notebook](docs/images/notebook-desktop.png)

## Start here

Use **Node.js 24** (see [.nvmrc](.nvmrc)), npm, and a working native `sqlite3`
installation. You do not need a database server or a global Caminte CLI.

```bash
git clone https://github.com/biggora/caminte-examples.git
cd caminte-examples
npm ci
npm run setup
npm run db:seed
npm run dev
```

Open **http://127.0.0.1:5173**. The API listens on http://127.0.0.1:3001.
Use `Ctrl+C` to stop development servers.

`setup` creates `examples/express-api/.env` with a random session secret and
keeps an existing file unchanged. Seeding adds three projects and sixteen
tasks only when there are no projects; it never resets an existing notebook.

Projects and tasks are saved in `examples/express-api/data/projects.sqlite`.
**Session preferences also use SQLite:** your selected project survives page
reloads and API restarts with the same cookie and session secret. Sessions are
stored in `sessions.sqlite` beside the project database by default. Published
`connect-caminte@1.0.1` includes the SQLite initialization and shutdown fixes.
See [session behavior and limitations](docs/sessions.md).

## Examples and recipes

| Entry | What it demonstrates |
|---|---|
| [Express API](examples/express-api/README.md) | Caminte models, relations, validation, SQLite, filtering, pagination and connect-caminte sessions |
| [React + Vite](examples/react-vite/README.md) | A TypeScript client using the API, cookie preferences, loading and error states, desktop and mobile layouts |
| [Vue + Vite](examples/vue-vite/README.md) | Composition API, typed HTTP calls, CRUD forms, request cancellation and SQLite session preferences through Express |
| [Next.js](examples/nextjs/README.md) | An independent App Router notebook using Caminte in Server Components and Server Actions, with its own SQLite database |
| [Existing Express project](docs/recipes/caminte-cli.md) | Generate models and routes with `caminte-cli`; initialize the schema and mount the routes |
| [Generated REST application](docs/recipes/caminte-generator.md) | Create and run an Express application with `caminte-generator` and `cjs-rest` |

React/Vite and Vue/Vite use the Express API. Next.js is a separate application
that accesses Caminte in its server components and actions.

## Run the Vue.js + Vite example

After the root `npm ci`:

```bash
npm run setup
npm run db:seed
npm run vue:dev
```

Open **http://127.0.0.1:5174**. This command starts the Vue client and Express
API together. Stop another API development command first if it already uses
port 3001. Vue and React use the same project/task and session databases.
For production, stop development, run `npm run vue:build`, then `npm run vue:start`
and open http://127.0.0.1:3001. See the [Vue walkthrough](examples/vue-vite/README.md).

## Run the Next.js example

After the root `npm ci`:

```bash
npm run next:seed
npm run next:dev
```

Open **http://127.0.0.1:3002**. This example runs its own Next.js server and uses
`examples/nextjs/data/notebook.sqlite`. It needs neither the Express API nor
the React/Vite client running. Seed is optional; the first request can initialize
an empty notebook. For production, stop development and run `npm run next:build`
followed by `npm run next:start`. See its [walkthrough](examples/nextjs/README.md).

## How it fits together

```text
React or Vue + Vite ── HTTP /api ──> Express 5 ── Caminte ──> SQLite
                                  │
                            express-session
                                  │
                            connect-caminte
                              (SQLite)
```

During development, Vite proxies `/api` to Express. In the production build,
Express serves the compiled client and API from one origin. The browser never
imports the ORM or database drivers.

The two CLI packages are development tools. `caminte` scaffolds an existing
project; `cjs-rest` creates an application. Both also expose the legacy `cjs`
alias, so the recipes use the distinct commands and pinned package versions.
The notebook's models were scaffolded with `caminte-generator@2.0.0` and extended
with defaults and validation. Its server and client are written for this example;
it is not an unmodified generator output.

## Run the built application

Stop `npm run dev`, then:

```bash
npm run build
npm start
```

Open **http://127.0.0.1:3001**. This serves the production frontend build locally.
`npm start` alone starts the API; build the client first to serve its interface.
This example is a shared local workspace without authentication or per-user data.
It is not a public multi-user service.

## Checks

```bash
npm run check
npm test
npm run test:ui
npm run test:next
npm run test:vue
```

Install the browser once with `npx playwright install chromium` before running
`test:ui`. On Linux CI, use `npx playwright install --with-deps chromium`.

- `check`: ESLint and TypeScript.
- `test`: actual HTTP CRUD, validation, scoped deletion, filtering, pagination,
  session cookies, SQLite persistence across OS processes, and graceful shutdown.
- `test:ui`: builds the frontend, then checks browser CRUD, validation, sessions,
  pagination and mobile navigation against a real API with temporary data.
- `test:next`: builds Next.js, then exercises Server Actions, server-rendered
  reads, validation, scoped task writes, persistence across restart and mobile layout.
- `test:vue`: builds Vue, checks production CRUD, sessions, error rollback,
  obsolete-request cancellation and mobile dialogs, then exercises the Vite proxy.

Tests do not use or delete your notebook database. The browser suite uses port
3101; the Next suite uses ports 3201 and 3202; the Vue suite uses port 3103 and
ephemeral ports for its development proxy. Tests start their own servers.
Screenshots and failure
traces go into the ignored `test-results/` directory.

All dependencies come from npm and the committed lockfile. No sibling checkout,
`npm link`, or local core override is needed. See [CONTRIBUTING.md](CONTRIBUTING.md)
and the [dated verification record](docs/verification-2026-12-17.md) for scope and limitations.

## Troubleshooting

- **Cannot load `sqlite3`:** allow its install script if your npm configuration
  blocks native addons, then run `npm rebuild sqlite3`. A source build needs the
  platform's compiler tools; downloaded binaries must match your OS and runtime.
- **Port in use:** stop the other server. Vite uses a strict port so the documented
  URL does not silently change. If you change the API `PORT` in its `.env`, also
  set `API_TARGET` when starting Vite; see the [client guide](examples/react-vite/README.md).
- **Missing session secret:** run `npm run setup`; an existing `.env` is preserved,
  so fill in its `SESSION_SECRET` if it is blank.
- **Existing data:** seeding intentionally keeps it. Use a different `DATABASE_FILE`
  in the API `.env` for a separate notebook.

## License

[MIT](LICENSE).
