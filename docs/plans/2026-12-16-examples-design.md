# First release: Express API and React/Vite

The examples help a developer move from the Caminte API reference to a working
application. One npm workspace contains an Express 5 API and a React/TypeScript
client for projects and tasks. SQLite requires no database server. The API owns
models, validation, relations, pagination and session preferences.
The client uses fetch through Vite's development proxy; Express serves the
built client in production. No database code enters the browser bundle.

Use published packages and pinned lockfile dependencies. CLI recipes show
`caminte` for an existing Express project and `cjs-rest` for a complete generated
application. Generated models can be extended with explicit validations and
relations; the example server owns its initialization and shutdown lifecycle.

The interface is an understated project notebook: warm paper, dark ink, green
accents, clear task rows and responsive navigation. It supports CRUD, status
filtering and pagination, including loading, empty and validation states.
The selected project is stored by connect-caminte through express-session.
Published connect-caminte 1.0.0 fails its first operation on a fresh SQLite
session database. The first release therefore uses its memory adapter, and
explicitly tests that preferences reset when the API process restarts. Project
and task data remains persistent in SQLite. No private store workaround or
unpublished sibling dependency is used.
This is a local shared workspace, without authentication or per-user data.

Verification: fresh npm installation; API CRUD and invalid input; persistence
across separate processes, with the documented session reset; clean shutdown; TypeScript
and lint checks; production build; browser CRUD, refresh, filtering and mobile
layout. Tests use temporary databases. Next.js, Vue and PostgreSQL are later
increments, and must not be presented as tested integrations in this release.
