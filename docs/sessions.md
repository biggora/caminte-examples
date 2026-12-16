# Persistent SQLite sessions

The API uses the public `require('connect-caminte')(session)` factory, where
`session` is the `express-session` module. This is an Express integration; the
React application sends HTTP requests and receives an HTTP-only cookie.

## Published versions

The notebook uses `caminte@1.0.2` and `connect-caminte@1.0.1` from npm.
The store release fixes waiting for SQLite table/index initialization and closing
the SQLite handle once, including concurrent or repeated shutdown calls.
It replaces the initial example's memory-session fallback.

The API mounts the middleware immediately. Store operations wait for initialization
internally; there is no consumer readiness delay, manual session-table migration,
private schema access or local package override. The constructor callback is not
a database-readiness signal.

Project/task data and sessions use separate SQLite files. By default the session
file is `sessions.sqlite` beside `DATABASE_FILE`. Set `SESSION_DATABASE_FILE`
in the API environment to select another file. Its path is resolved relative to
the API example directory, just like `DATABASE_FILE`.

| Action | Project/task data | Selected-project preference |
|---|---|---|
| Reload in the same browser | Kept | Kept with the cookie |
| Open an isolated browser context | Kept; this is a shared workspace | Separate session |
| Forget project selection | Kept | Session destroyed and cookie cleared |
| Restart the API process | Kept in SQLite | Kept in SQLite with the same valid cookie and secret |

Keep `SESSION_SECRET` stable across restarts. Changing it invalidates existing
cookies. Sessions expire after one day by default; session data is read through
the store, rather than exposed directly to the client.

On shutdown the HTTP server stops first, then the public store `shutdown()`
finishes, and finally the project ORM disconnects. Tests check immediate first
store operations, concurrent/repeated shutdown and immediate shutdown after
construction. Three separate API processes verify session persistence and that
logout remains effective after another restart.

The example has no authentication, accounts or access-control system. A session
preference does not limit access to project data. SQLite files must be available
to the process using them; this example does not demonstrate distributed session
storage or other adapters.

See the [published-release verification](verification-2026-12-17.md). The
[initial verification](verification.md) records the superseded memory fallback.
