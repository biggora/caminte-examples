# Vue + Vite notebook

This client uses the existing Express API. Database drivers and Caminte belong
on the server. Keep this workspace independent of the React and Next clients;
its small HTTP contract is local, with no shared framework package.

Use Composition API, TypeScript and single-file components. Keep state in App.vue;
cancel obsolete reads in watch cleanup and on unmount. Native dialog provides
focus handling, Escape and modal interaction. Forms show server errors locally.

From the root: `npm run setup`, `npm run db:seed`, `npm run vue:dev`.
Check with `npm run check`, `npm run test:vue`. `vue:build` and `vue:start` serve
the production client through Express. Tests use temporary SQLite databases.
