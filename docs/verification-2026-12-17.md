# Published-release verification — 2026-12-17

This supersedes the [initial memory-session fallback](verification.md).
Checks used Windows x64, Node 24.21.0 and npm 11.19.0, with normal registry
installations from https://registry.npmjs.org and no local-core/store override.

## Registry results

| Package | Published latest at verification | Example action |
|---|---|---|
| caminte | 1.0.2 | Updated dependency and lockfile |
| connect-caminte | 1.0.1 | Updated dependency and lockfile; enabled SQLite sessions |
| caminte-cli | 2.0.1 | Updated pinned recipe and verified initialization |
| caminte-generator | 2.0.0 | Kept this published version and its database preparation step |

The generator's local source package declares 2.0.1, but `npm view` returned
E404 for that version. A prefer-online check of all published versions and
the latest tag still listed 2.0.0. No publication or upstream change was made.

The installed connect-caminte implementation matches the fixed local source
after normalizing line endings. Its bundled changelog describes first-operation
SQLite initialization and concurrent/repeated shutdown fixes. Installed package
integrities are recorded in the updated lockfile.

## SQLite session checks

- An immediate public `get()` on a fresh SQLite store returned null without error.
  A subsequent public `set()` / `get()` preserved the saved preference.
- Concurrent `shutdown()` / `close()`, repeated `close()`, and shutdown immediately
  after construction passed without store errors. The SQLite file was renamable
  after closure, confirming that the native handle was released.
- The example now uses a separate `sessions.sqlite` beside its project database,
  with an optional `SESSION_DATABASE_FILE` setting. Temporary test directories
  also exercise an explicit session path with a newly created parent directory.
- Three independent API processes verify project persistence, session persistence
  with the same cookie/secret, logout, and the absence of the destroyed preference
  after another restart. Each process exits naturally with code 0, no termination
  signal and empty stderr. On Windows the harness requests graceful shutdown over IPC.

There is no private-schema access, readiness sleep or manual migration of session
tables. Store initialization and shutdown use the published package's public API.

## Other checks

`npm run check` passes ESLint and TypeScript. `npm test` passes seven API/session
tests without skips. `npm run test:ui` builds the production client and passes all
three Chromium scenarios, including CRUD, validation, cookie preferences and mobile
navigation. The release update does not add another frontend framework or database.

The published CLI 2.0.1 successfully initialized a package.json with no dependency
or script sections, installed its dependencies and generated a Task model/router.
Its installed consumer resolved caminte 1.0.2 and loaded sqlite3 successfully.

The published generator 2.0.0 was retested with core 1.0.2 and a fresh SQLite file
for each process, without preparation or startup delays. Its first POST returned
201 in two runs and 400/SQLITE_ERROR in one. This remains a race in the available
generator recipe, distinct from the fixed connect-caminte session lifecycle.
The explicit preparation step therefore remains documented for the published version.

Only Windows was run locally. The configured CI matrix and other adapters are
not newly verified by this update.
