# Session behavior in the first example

The API uses the public `require('connect-caminte')(session)` factory, where
`session` is the `express-session` module. This is an Express integration; the
React application only sends HTTP requests and receives an HTTP-only cookie.

## Why memory is the default

On 2026-12-16, an ordinary npm installation resolved `connect-caminte@1.0.0`.
With a fresh SQLite session file, constructing that store and immediately
calling its public `get()` returned `SQLITE_ERROR: no such table: session`.
The local upstream checkout contains a fix, but its existence does not prove
that the npm archive contains it. The notebook therefore selects `memory`
explicitly instead of depending on a sibling checkout, modifying installed
packages, or reaching into a private schema.

The **project/task database still uses SQLite**. Only the selected-project
preference uses memory sessions:

| Action | Project/task data | Selected-project preference |
|---|---|---|
| Reload in the same browser | Kept | Kept with the cookie |
| Open an isolated browser context | Kept; this is a shared workspace | Separate session |
| Forget project selection | Kept | Destroyed |
| Restart the API process | Kept in SQLite | Reset |

Memory sessions are not shared across API processes. The example has no
authentication, accounts or access-control system. The session preference is
not a way of limiting access to project data.

## When persistent SQLite sessions are added

First update `connect-caminte` and the lockfile to a published release containing
the lifecycle fix. Add a dedicated session database and configure the public
store options. Verify first-request initialization, expiry, logout, persistence
with the same cookie across separate application processes, and public
shutdown. Update the process test: it currently asserts the intentional reset.
Do not treat a local archive test as evidence of a published-package result.

Other session adapters require their own drivers, services and verification.
They are not automatically tested by this SQLite/memory example.
