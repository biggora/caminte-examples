# Next.js verification — 2026-12-17

## Runtime and dependency mode

Windows x64, Node 24.21.0, npm 11.19.0, Chromium through Playwright 1.66.0.
Registry metadata was checked before implementation. Published stable versions
used by the example are Next.js 16.5.2, React/React DOM 19.3.1, caminte 1.0.2,
sqlite3 6.0.1 and server-only 0.0.1. All are normal installed npm dependencies
with integrity entries in the repository lockfile. No linked core checkout,
private tarball or dependency on another example is used.

The installed Next.js documentation was checked for serverExternalPackages,
async searchParams, Server Actions, revalidatePath and route segment configuration.
Cache Components is not enabled. The page uses the Node.js runtime and renders
on demand. SQLite and the dynamic CommonJS Caminte adapter loader stay external
to the server bundle, behind a server-only import.

## Results

| Check | Result |
|---|---|
| Next seed | Fresh data created; repeating the command preserves it |
| `npm run check` | ESLint and both frontend TypeScript checks pass |
| `npm run next:build` | Production Turbopack compilation and type check pass |
| `npm run test:next` | Four production scenarios pass |
| Development CLI | Browser CRUD, validation, filtering and pagination scenario passes |
| Server rendering | HTTP HTML contains the database-backed project heading and task rows |
| Fresh source export | New directory, normal `npm ci`, type/lint checks and all three test suites pass |
| Build-time isolation | An explicitly configured, nonexistent runtime database path remains absent during the build |

The source export contained current repository source files, including uncommitted
changes, but no inherited node_modules, .next output, local environment files or
databases. Its install resolved Next 16.5.2, caminte 1.0.2 and sqlite3 6.0.1 from
the lockfile. The existing Express suite passed seven tests and the React/Vite
production browser suite passed three. This was a local source export, not a
claim that the new example was already pushed to GitHub.

Production browser scenarios exercise actual Server Actions for project and task
CRUD, empty-input validation, completion, filters, pagination, reload and scoped
deletion. A tampered hidden parent-project ID is rejected and leaves the task
unchanged. Deleting a new project preserves the seeded projects and their tasks.

A separate fresh database starts with the empty-state UI, accepts its first
project/task through forms, and preserves them across two separate Next CLI
processes without running the seed. After the second process stops, its SQLite
file is renamable. Test data is temporary, with a different file for each fixture.
Port availability is checked before starting a test server.

Mobile layout is checked at 390px, including absence of horizontal overflow;
desktop screenshot uses 1440px. Invalid query parameters render the custom
not-found UI with noindex metadata. Because this route streams a loading boundary,
this is not a claim that every not-found response has HTTP status 404.

The test bootstrap runs the real installed Next CLI. On Windows, IPC requests its
ordinary SIGTERM handler with the signal name. The production process exits with
Next's expected code 143, no termination signal and empty stderr; development
exits with code 0. A forced timeout termination fails the assertions. Next owns
the process lifecycle: this verifies persistence and released files, not a custom
awaited ORM shutdown hook.

## Scope

This verifies a local, long-running Node server with SQLite. It does not establish
Edge, static-export, serverless filesystem, distributed SQLite or authenticated
multi-user behavior. The root CI workflow includes the new test command for
Windows and Ubuntu; no remote CI execution is claimed.
