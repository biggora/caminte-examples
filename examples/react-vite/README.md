# React + Vite

A TypeScript frontend for the [Express API](../express-api/README.md).
Start both from the repository root with `npm run dev`; visit
http://127.0.0.1:5173.

## What to try

- Create and edit a project, add tasks, rename them, and mark them complete.
- Filter between all, open and completed tasks. The seeded first project spans
  two pages so pagination is visible immediately.
- Submit an empty name or title to see server validation in the form.
- Select another project and reload: its selection comes back from the session.
  Use **Forget project selection** to destroy that session and return to the first
  project. Restarting the API also resets memory preferences, while task data stays.
- Open a narrow viewport and use **Your projects** to switch projects.
- Delete a project after confirmation: only its own tasks are deleted.

## Integration points

- [src/api.ts](src/api.ts) defines the HTTP response types and the small `fetch`
  helper. These client types are the example API's contract; they do not imply
  generated end-to-end types from the ORM.
- [src/App.tsx](src/App.tsx) loads projects/preferences, fetches filtered pages,
  cancels obsolete reads with `AbortController`, and handles form mutations.
  Task checkboxes update immediately and restore their previous state on failure.
- [vite.config.ts](vite.config.ts) proxies `/api` to port 3001. Cookies stay on
  the browser's current origin; no CORS setup or database credential is needed
  in the client. The proxy preserves the request host for the API origin check.

If the API runs on a different port, set `API_TARGET` in the shell that starts
the client. For example, in PowerShell:

```powershell
$env:API_TARGET = 'http://127.0.0.1:3002'
npm run dev --workspace=@caminte-examples/react-vite
```

On POSIX shells:

```bash
API_TARGET=http://127.0.0.1:3002 npm run dev --workspace=@caminte-examples/react-vite
```

The dev proxy is not a deployment server. `npm run build` at the repository root
compiles this client; `npm start` then serves it through Express on port 3001.
For standalone static hosting, arrange a same-origin `/api` reverse proxy.
The interface uses local font fallbacks and SVG/CSS artwork, with no external
font, image, analytics or component-service requests.
