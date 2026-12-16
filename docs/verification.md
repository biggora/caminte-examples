# Verification — 2026-12-16

Historical first implementation. The memory-session fallback below was replaced
after the fixed packages were published. See the [2026-12-17 verification](verification-2026-12-17.md)
for the current SQLite session behavior and dependency versions.

## Environment and dependency mode

Windows x64, Node 24.21.0, npm 11.19.0. The notebook uses the committed npm
lockfile and published `caminte@1.0.1`, `connect-caminte@1.0.0`, Express 5.3.0,
express-session 1.19.0 and sqlite3 6.0.1. React 19.3.1 and Vite 8.4.4 build the
client. No sibling checkout, symlink, tarball override or modified npm package
is used by the notebook.

## Checks

| Check | Result |
|---|---|
| `npm run setup` and `npm run db:seed` | Creates local configuration and 3 projects / 16 tasks |
| `npm run check` | ESLint and TypeScript pass |
| `npm test` | 6 tests pass, no skipped tests |
| `npm run test:ui` | Production build and 3 Chromium tests pass |
| Independent clone | `git clone --no-hardlinks`, fresh `npm ci`, setup, seed, check, API and browser tests pass |
| Vite development proxy | Browser project creation and session cookie survive reload through the real dev server |
| Browser console | No errors in the checked desktop scenario |
| Responsive layout | 390px mobile navigation/dialog and 1440px desktop verified; screenshots in `docs/images/` |
| CLI recipe | Installed published CLI; generated model/routes; documented server snippet passed HTTP CRUD |
| Generator recipe | Installed published generator; generated app and Task model; explicit DB preparation; HTTP CRUD passed |

The independent clone had its own Git objects, node_modules, configuration and
SQLite data. Repeating the seed kept existing projects intact. Its final
`git status --short` was empty; dependency inspection resolved the same published
core and store versions without an override. The clone's origin was a local
source checkout, not a claim that the new repository had been pushed to GitHub.

API tests verify that deleting one project preserves other projects' tasks,
task URLs enforce parent ownership, invalid fields are rejected, and filtering
and pagination are performed through ORM queries. Session tests carry actual
cookies through preference saves and destruction.

The persistence test starts two separate API processes with the same SQLite
file. Data survives; the memory-backed preference intentionally resets. Both
processes close HTTP and database resources and exit with code 0, no signal
and empty stderr. On Windows the harness requests the server's normal shutdown
path over IPC; this is not a claim about POSIX signal delivery on Windows.

CLI recipe verification extracted the server snippet from its Markdown file.
The generated application's verification used its generated app module, with a
test wrapper to close its HTTP server and exposed model schema. It does not
establish that the generator's original `bin/www` implements graceful shutdown.

## Published-package findings

- Published connect-caminte 1.0.0 returned `SQLITE_ERROR: no such table: session`
  for an immediate public `get()` on a fresh SQLite file. The notebook uses
  memory sessions and documents their reset; it does not hide a private workaround.
- The published generator can serve a first write before SQLite table creation
  finishes. Its recipe explicitly prepares the database with public ORM methods.
- In this npm 11 environment, the CLI initializer's nested installation failed
  with `EALLOWSCRIPTS` when invoked under npm exec/run. Direct Node invocation
  of the installed initializer succeeded; the recipe uses that path.
- Published CLI/generator consumer installs emitted deprecation warnings for
  some generated development/middleware dependencies, including multer 1.x in
  the generated REST app. That middleware is not used by the notebook API.

## Limits

SQLite and memory are the only demonstrated adapters. PostgreSQL, Redis,
MongoDB, Next.js, Vue and Nuxt are not tested by this release. The GitHub Actions
workflow is configured for Windows and Ubuntu on Node 24; no remote workflow
result is claimed. Native sqlite3 installation still depends on platform
binary/compiler support. This is a local shared workspace, without authentication.
