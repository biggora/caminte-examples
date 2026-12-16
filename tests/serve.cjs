const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createApplication } = require('../examples/express-api/src/app.cjs');

async function main() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'caminte-example-browser-'));
  const databaseFile = path.join(directory, 'projects.sqlite');
  const seed = spawnSync(
    process.execPath,
    [path.resolve(__dirname, '../examples/express-api/scripts/seed.cjs')],
    {
      env: { ...process.env, DATABASE_FILE: databaseFile },
      stdio: 'inherit',
    },
  );
  if (seed.status !== 0) throw new Error('Could not seed browser test data.');
  const application = await createApplication({
    databaseFile,
    sessionSecret: 'isolated-browser-test-session-secret',
    clientDirectory: path.resolve(__dirname, '../examples/react-vite/dist'),
  });
  const server = application.app.listen(3101, '127.0.0.1');
  let stopping = false;
  function shutdown() {
    if (stopping) return;
    stopping = true;
    server.close(async () => {
      await application.close();
      fs.rmSync(directory, { recursive: true, force: true });
    });
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
