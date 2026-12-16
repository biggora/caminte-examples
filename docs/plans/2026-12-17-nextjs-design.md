# Next.js example

Add an independent Next.js App Router workspace for the same project/task domain.
Server Components read typed Caminte models; Server Actions validate and write
explicit fields, check task/project association, revalidate and redirect.
Only pending/error form state and deletion confirmation need a Client Component.
Project, status and pagination are URL state. The visual notebook keeps the
existing paper, ink and green palette, with inline forms and native disclosure.

Use published stable Next.js, React, Caminte and sqlite3, pinned in the lockfile.
Node runtime and server-only guard isolate database code. External packages retain
Caminte's dynamic CommonJS adapter loading and native SQLite loading. One global
initialization Promise survives hot reload; await schema preparation before reads.
Use a separate local SQLite file and a non-destructive seed. No shared example
package or custom Express server is needed.

Verify TypeScript and lint, production build with no database initialization at
build time, browser CRUD and validation, URL filtering/pagination, parent checks,
fresh database startup, persistence across separate Next CLI processes and mobile
layout. Also exercise the development CLI. Keep the existing Express/Vite checks.
