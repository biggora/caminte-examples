# Generate a complete REST application

`caminte-generator` creates an Express application. Use `cjs-rest` rather than
the `cjs` alias shared with `caminte-cli`.

Run these commands in a directory where `generated-api` does not already exist:

```bash
npm exec --yes --package=caminte-generator@2.0.0 -- cjs-rest --init generated-api --adapter sqlite3
cd generated-api
npm install
npm exec --yes --package=caminte-generator@2.0.0 -- cjs-rest --generate Task title completed:bool
```

Initialization writes files without installing dependencies. Generating models
expects the initialized `models/` and `test/` directories: run `--init` first.
The two `npm exec` commands above do not trigger nested installations inside
the generator; the application dependency installation is its own explicit step.

## Initialize the fresh SQLite database

Rechecked on 2026-12-17: npm still lists `caminte-generator@2.0.0` as latest;
`2.0.1` was not available from the registry. With published `caminte@1.0.2`,
one of three immediate first writes on separate fresh SQLite databases still
returned 400 with `SQLITE_ERROR`. Keep the preparation step below for this version.

The checked published template starts listening before its asynchronous
`autoupdate()` has finished. An immediate first write on a fresh SQLite file
returned 400 with `SQLITE_ERROR` in the verification run. Initialize this
example's database explicitly before starting the generated server.
Save this as `prepare-db.cjs` in `generated-api`:

```javascript
require('dotenv').config();
const { Schema } = require('caminte');
const config = require('./config');
const settings = config.db[process.env.NODE_ENV || 'production'];
const schema = new Schema(settings.driver, settings);
require('./models/Task')(schema);

schema.autoupdate()
  .finally(() => schema.disconnect())
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
```

```bash
node prepare-db.cjs
npm start
```

The server listens on http://localhost:3000. Check `GET /health`, then create a
task with `POST /api/tasks` and a JSON body:

```json
{ "title": "Try the generated API", "completed": false }
```

`GET /api/tasks` returns a pagination object with an `items` array.
The generated app also supports `GET`, `PUT` and `DELETE /api/tasks/:id`.
For `PUT`, send the JSON header and fields you want to update, such as
`{ "title": "Updated task", "completed": true }`.

The generated `.env` and `config/index.js` choose the database and port.
The generated `.env` sets `DB_NAME=database`, so SQLite uses the file `database`
in the application directory. The configuration's fallback paths apply only when
that environment value is absent. `NODE_ENV` selects the environment settings.
Run the server from its project directory.
Startup enables `autoupdate`; review this before connecting an existing database.

The generated generic REST API and its response fields differ from the notebook's
[explicit project/task endpoints](../../examples/express-api/README.md).
This recipe demonstrates published generator output; it is not the notebook's
entire server source. Inspect generated dependencies, validation and lifecycle
before developing it into a public application. The checked published template
still installs older middleware, including multer 1.x; the notebook does not use it.

`--typescript` generates TypeScript **models**, while application code remains
JavaScript; run its generated `npm run build:models` before startup. It does not
generate a Next.js, Vite, Vue or all-TypeScript application. There is no
`--dry-run` option in this generator.
