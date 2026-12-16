# Next.js + CaminteJS

A standalone project notebook using **Next.js 16.5.2**, React 19.3.1,
**caminte 1.0.2** and sqlite3 6.0.1 from npm. Versions are pinned in its manifest
and the repository lockfile. No other example or Caminte source checkout is
required to run it.

![The Next.js notebook](../../docs/images/nextjs-desktop.png)

## Run it

Use Node 24 and run these commands from the repository root:

```bash
npm ci
npm run next:seed
npm run next:dev
```

Open **http://127.0.0.1:3002**. Stop with `Ctrl+C`.
Seeding creates two projects and eleven tasks only when no projects exist.
It keeps an existing notebook unchanged. Seeding is optional: starting with
an empty database lets you create your first project through the interface.
This example does not need `npm run setup` or an Express session secret.

For a production build, stop the development server and run:

```bash
npm run next:build
npm run next:start
```

The URL stays http://127.0.0.1:3002. The default database is
`examples/nextjs/data/notebook.sqlite`. For another path, set `DATABASE_FILE`
in the shell or copy [.env.example](.env.example) to `.env.local` in this example.
Relative paths are resolved against `examples/nextjs`, the Next application's
working directory. Both Next and the seed script load Next environment files;
shell variables take precedence. Seed uses Node 24's TypeScript support and the
`react-server` condition for the `server-only` guard, without a separate build.

## Follow the integration

```text
Browser URL / forms → Next.js Server Components / Server Actions → Caminte → SQLite
```

1. [lib/database.ts](lib/database.ts) imports `server-only`, defines typed Project
   and Task models, registers validation and relations, and awaits `autoupdate()`.
   A process-wide Promise reuses initialization across concurrent requests and
   development hot reload. A failed initialization closes the schema and can retry.
2. [app/page.tsx](app/page.tsx) is a Server Component. It awaits `searchParams`
   and reads projects, task counts and paginated rows through Caminte. Project,
   status and page live in the URL, so bookmarks, reload and browser navigation
   retain the selected view without session middleware.
3. [app/actions.ts](app/actions.ts) validates each form on the server. It loads
   the target records, verifies that a task belongs to the submitted project,
   and selects explicit fields to write. Project deletion removes only that
   project's tasks. `revalidatePath('/')` refreshes the current view; creating
   a project or task redirects to the appropriate project. Redirect is outside
   the error-catching block because Next uses a thrown control-flow exception.
4. [app/mutation-form.tsx](app/mutation-form.tsx) is the small Client Component
   boundary: `useActionState` handles errors and pending submissions, and delete
   buttons request confirmation. Model instances and drivers stay on the server.

The configuration leaves Cache Components disabled and renders the page per
request with `dynamic = 'force-dynamic'` on the Node.js runtime. No database is
opened while building the page. [next.config.ts](next.config.ts) externalizes
`caminte` and `sqlite3` so Caminte can load its CommonJS adapters and the native
SQLite addon at runtime. The runtime database path is excluded from Turbopack
file tracing: mutable local data is not a build asset.

This follows the installed Next version's documentation for
[server external packages](https://nextjs.org/docs/app/api-reference/config/next-config-js/serverExternalPackages),
[Server Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
and [Server Actions](https://nextjs.org/docs/app/guides/server-actions).

## What this example covers

Create, rename and delete projects; create, edit, complete, reopen and delete
tasks. Use the All tasks / To do / Done links and eight-row pagination. The first
seeded project spans two pages. Submitting an empty name or title demonstrates
server validation; each form shows its own error and pending state. There are
empty, loading, error and not-found states, plus a responsive mobile layout.

This example uses the core ORM directly. `connect-caminte` remains demonstrated
by the [Express example](../express-api/README.md), where `express-session`
provides its middleware contract. The two Caminte CLIs generate Express-oriented
scaffolds; their [recipes](../../README.md#examples-and-recipes) are separate from
this App Router integration.

## Data lifetime and deployment scope

The SQLite file is persistent across Next process restarts. Keep it on a writable,
persistent local volume. This example targets a long-running Node server with
one process; it does not demonstrate Edge runtime, static export, ephemeral
serverless filesystems, or distributed database coordination.

Next owns its HTTP server and process lifecycle. The ORM connection is reused
for the lifetime of that process; the operating system releases it on exit.
The seed script explicitly calls `closeDatabase()`. Restart verification checks
that the stopped process releases the file and that another process reads the
saved data. The example does not claim that Next's CLI awaits an ORM-specific
disconnect hook.

As with the other notebook, this is a shared local workspace without login or
per-user authorization. Parent-project checks protect task routing, not user
identity. The `automigrate()` operation is not used; project deletion
is an explicit sequence, not a transaction.

## Verify it

```bash
npm run check
npx playwright install chromium
npm run test:next
```

The browser suite builds and starts the actual Next production CLI, uses its
Server Actions, checks fresh SQLite initialization, restarts a process on the
same database, and checks mobile layout. Test data is temporary. Ports 3201 and
3202 must be free. [Verification details](../../docs/nextjs-verification-2026-12-17.md)
record the runtime, dependency mode and limitations.
