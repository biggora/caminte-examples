# Vue/Vite verification — 2026-12-17

## Runtime and dependency mode

Windows x64, Node 24.21.0, npm 11.19.0, Chromium through Playwright 1.66.0.
Current stable npm metadata was checked before implementation. The example uses
Vue 3.5.47, Vite 8.4.4, @vitejs/plugin-vue 6.1.1, vue-tsc 3.4.2 and TypeScript
7.0.2. The existing API uses published caminte 1.0.2, connect-caminte 1.0.1 and
sqlite3 6.0.1. Manifests and the root lockfile pin versions. No local-core override,
private tarball or linked Caminte checkout is used.

Vue's tooling, TypeScript and watcher-cleanup documentation and Vite's proxy
reference were checked. The frontend imports its own API contract, not another
client's source. Database libraries stay in the shared Express API.

## Results

| Check | Result |
|---|---|
| `npm run check` | ESLint, Vue single-file component checks and vue-tsc pass; React/Next type checks remain included |
| `npm run vue:build` | Vue/Vite production build passes |
| `npm run test:vue` | Four scenarios pass against temporary data |
| Production startup | Tests launch the actual `scripts/start-vue.cjs`; the HTML title confirms the Vue build is served |
| Development proxy | Real Vite dev server creates a project, restores its selection on reload and uses an HTTP-only session cookie |
| Fresh source export | Ordinary `npm ci`, lint/type checks and all four test suites pass |

The fresh export contained current source, including the new uncommitted Vue files,
but no inherited node_modules, builds, environment files or databases. Its lockfile
installation resolved Vue 3.5.47, Vite 8.4.4, caminte 1.0.2 and connect-caminte 1.0.1.
It passed four Vue tests, seven API tests, three React/Vite browser tests and four
Next.js scenarios, with no skipped tests. This was a local source export, not a
claim that the new example had already been pushed to GitHub.

The production CRUD scenario exercises project and task create/edit/delete,
empty-name/title server validation, completion, filters, pagination, session
restore on reload and explicit preference destruction. Project deletion leaves
the seeded project's tasks present.

A failed-write scenario deliberately returns a 503 from the browser route for
a task PATCH and verifies an error message plus checkbox rollback. A controlled
late response from an obsolete filter cannot overwrite the newer filter's rows.
These are intentional UI fault/latency simulations; other requests use the real API.

Mobile checks use 390px, project navigation, initial dialog focus, Escape and
absence of horizontal overflow. The desktop screenshot uses 1440px. The successful
mobile/desktop scenario has no browser console errors. Screenshots are in
`docs/images/vue-desktop.png` and `docs/images/vue-mobile.png`.

Tests seed an owned temporary SQLite database, with a separate session file,
instead of the developer's data. The dev-proxy scenario uses separate temporary
data and ephemeral ports and explicitly closes Vite, HTTP and ORM/store resources.
The production test server uses port 3103 and refuses to reuse an existing server.

## Scope

The example demonstrates Vue SPA integration with the existing Express API and
its SQLite/session configuration. It does not demonstrate Vue SSR, Nuxt, other
database adapters, authentication or per-user authorization. The root CI workflow
includes the Vue suite on Windows and Ubuntu; no remote CI execution is claimed.
