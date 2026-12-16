# Add Caminte to an existing Express project

`caminte-cli` writes models, routes, tests and API descriptions inside a project.
It does not create or start an Express application. Its distinct executable is
`caminte`; avoid the legacy `cjs` alias when both CLI packages are installed.

## Scaffold a scratch project

Run this in a **new directory**. The initializer's `--force` deliberately permits
its scaffold writes in this owned scratch project; use `--dry-run` first when
working in an existing application.

```bash
mkdir cli-notebook
cd cli-notebook
npm init -y
npm install express@5.3.0
npm install --save-dev caminte-cli@2.0.0
node node_modules/caminte-cli/bin/caminte --init --adapter sqlite3 --force
npm pkg set scripts.caminte=caminte
npm run caminte -- --crud Task title completed:bool
```

Installing Express first also creates the `dependencies` map expected by the
published CLI initializer. We invoke the installed initializer directly with
Node: in the checked npm 11 environment, running it under `npm exec` or `npm run`
caused its nested `npm install` to reject inherited `--allow-scripts` settings.
Subsequent generation does not install dependencies, so `npm run caminte` is fine.
If the initializer logs an installation error, do not treat exit code 0 as proof
that dependencies installed; run `npm install` explicitly and inspect the result.

Generated files include `database.js`, `models.js`, `models/TaskModel.js` and
`routes/tasks.js`. The CLI pins its own driver ranges; commit the resulting
lockfile and verify the installed native `sqlite3` driver.

## Mount the routes and await the schema

Save this as `server.cjs` in `cli-notebook`:

```javascript
const express = require('express');
const caminte = require('caminte');
const app = express();
app.use(express.json());

require('./models').init(app);
const schema = caminte.schema;
app.use('/api/tasks', require('./routes/tasks'));

async function main() {
  await schema.autoupdate();
  const server = app.listen(Number(process.env.PORT || 3002), '127.0.0.1', () => {
    console.log(`Listening: http://127.0.0.1:${server.address().port}`);
  });
  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    server.close(() => {
      schema.disconnect().catch((error) => {
        console.error(error);
        process.exitCode = 1;
      });
    });
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
}

main().catch(async (error) => {
  console.error(error);
  await schema.disconnect();
  process.exitCode = 1;
});
```

Run `node server.cjs`, then call `GET http://127.0.0.1:3002/api/tasks`.
`POST /api/tasks` accepts `{ "title": "Try Caminte", "completed": false }`.
The initializer writes SQLite settings to `database.js`; review those before
using an existing database. Leave `AUTOUPDATE` unset in this recipe: the server
explicitly awaits initialization instead of relying on the loader's asynchronous
startup side effect.

The generated router has its own request/response contract and callback style.
It is not the same router or pagination contract as the handwritten
[notebook API](../../examples/express-api/README.md).
Review and extend model validation for your application. For example,
`schema.define()` alone does not require the task title to be nonempty.

## Preview later changes

```bash
npm run caminte -- --model Note body:text --dry-run
```

`--dry-run` previews without writing files or installing packages.
TypeScript/ESM generation requires a suitable build or loader; the CommonJS
recipe above deliberately uses the default generated JavaScript.
