# Vue.js + Vite + CaminteJS

A Vue 3 Composition API / TypeScript implementation of the project notebook,
using the [Express API](../express-api/README.md). Published stable versions are
**Vue 3.5.47**, **Vite 8.4.4**, @vitejs/plugin-vue 6.1.1 and vue-tsc 3.4.2.
The API uses published **caminte 1.0.2**, **connect-caminte 1.0.1** and sqlite3 6.0.1.
The manifests and root lockfile pin these versions; no sibling Caminte source
checkout or local npm override is required.

![The Vue notebook](../../docs/images/vue-desktop.png)

## Start development

Use Node 24 and run commands from the repository root:

```bash
npm ci
npm run setup
npm run db:seed
npm run vue:dev
```

Open **http://127.0.0.1:5174**. The command starts Vue/Vite and the Express API
on port 3001. Use `Ctrl+C` to stop both. If the API is already running, start
only the client with `npm run dev --workspace=@caminte-examples/vue-vite`.

`setup` creates the API's `.env` and session secret when missing. Seeding keeps
existing projects. Vue and React share that API's persistent project/task and
session databases; cookies on the same hostname also share the selected-project
preference. Choose a different `DATABASE_FILE` in the API configuration if you
want a separate notebook. The Vue implementation imports no React/Next source.

## Run the built application

Stop development, then:

```bash
npm run vue:build
npm run vue:start
```

Open **http://127.0.0.1:3001**. The startup script selects `vue-vite/dist` using
the API's `CLIENT_DIRECTORY` option and runs its existing HTTP/database lifecycle.
The default root `npm start` still serves the React build.

The Vite development proxy is not a production API server. For another static
hosting setup, provide a same-origin `/api` reverse proxy to Express.

## Follow the Vue integration

```text
Vue components → fetch /api → Express → Caminte → SQLite
                                  └─ express-session → connect-caminte → SQLite
```

- [src/App.vue](src/App.vue) owns `ref` state and computed project/page values.
  A `watch` fetches filtered pages, registering `AbortController` cleanup so
  obsolete project/filter reads cannot replace newer results. Initialization
  also cancels on retry/unmount. Mutations refresh the affected data.
- [src/api.ts](src/api.ts) defines the HTTP contract, explicit cookie behavior
  and typed errors. These types describe this example's API; they are not generated
  end-to-end types from the ORM. Caminte and database drivers stay in Express.
- [src/EditorDialog.vue](src/EditorDialog.vue) handles project/task forms with
  `v-model`, pending state, server field errors and emitted save/close events.
- [src/ModalDialog.vue](src/ModalDialog.vue) uses the native dialog for modal
  interaction, focus handling and Escape. Deletion requires confirmation.
- [vite.config.ts](vite.config.ts) loads the official Vue plugin and proxies
  `/api` to Express, preserving the original host for the API origin check.
  There is no client-side database secret or additional CORS configuration.

The single-page example does not need a router or state-management package.
The selected project is saved through the session API and restored on reload.
It also survives API restarts with the same database, cookie and signing secret.
**Forget project selection** destroys that session without deleting data.

Try empty names/titles for server validation, All tasks / To do / Done filters,
and the seeded first project's two pages. Checkboxes update immediately and
roll back if saving fails. There are loading, empty and retry states; on narrow
screens, **Your projects** opens navigation.

If the API uses another port, set `API_TARGET` in the shell that starts Vite.
For example in PowerShell:

```powershell
$env:API_TARGET = 'http://127.0.0.1:3004'
npm run dev --workspace=@caminte-examples/vue-vite
```

On POSIX:

```bash
API_TARGET=http://127.0.0.1:3004 npm run dev --workspace=@caminte-examples/vue-vite
```

This is the same local, shared workspace as the API example, without login or
per-user authorization. The current backend demonstrates SQLite; other adapters
require their drivers and their own verification. Fonts and artwork are local.

## Verify it

```bash
npm run check
npx playwright install chromium
npm run test:vue
```

The suite builds Vue and starts the actual `vue:start` script with temporary
SQLite data on port 3103. It tests CRUD, server validation, pagination, session
cookies, rollback of a failed write, cancellation of an obsolete read, and mobile
dialog focus/Escape. A separate scenario runs the real Vite dev server through
its proxy. It never uses the developer's notebook database.

See [verification details](../../docs/vue-verification-2026-12-17.md) for checked
versions, environment and scope. Official references:
[Vue tooling](https://vuejs.org/guide/scaling-up/tooling.html),
[watch cleanup](https://vuejs.org/guide/essentials/watchers.html#side-effect-cleanup),
[Vue TypeScript](https://vuejs.org/guide/typescript/overview.html) and
[Vite proxy](https://vite.dev/config/server-options#server-proxy).
