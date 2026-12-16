# Vue/Vite example

Add a TypeScript Vue 3 frontend for the existing Express API. Keep the same
project/task contract, persistent SQLite data and session preference so the
framework implementations can be compared. The client owns its HTTP types,
Composition API state, computed views, request cleanup and native dialogs.
Do not introduce a shared frontend package, router or global store.

Retain the notebook's paper, ink and green palette with a fresh-view heading.
Support CRUD, server field errors, pending forms, status filters and pagination,
with immediate completion feedback and rollback on failure. Abort superseded
reads. Mobile navigation and native dialog focus/Escape remain accessible.

Use current stable published versions from npm and the root lockfile. Root
Vue commands start Vite with Express or select the built Vue client for the
API's normal production lifecycle. The default React commands remain available.

Verify vue-tsc, Vue ESLint, production build, real HTTP/browser CRUD, session
restore/logout, failed-write rollback, stale-read cancellation, mobile layout
and actual Vite proxy writes/cookies. Use temporary data and retain all existing
Express, React and Next checks.
