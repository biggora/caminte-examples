const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, fork } = require('node:child_process');

const root = path.resolve(__dirname, '../..');
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'caminte-vue-browser-'));
const env = {
  ...process.env,
  HOST: '127.0.0.1',
  PORT: '3103',
  DATABASE_FILE: path.join(directory, 'projects.sqlite'),
  SESSION_DATABASE_FILE: path.join(directory, 'sessions.sqlite'),
  SESSION_SECRET: 'isolated-vue-browser-test-session-secret',
};
const seed = spawnSync(process.execPath, [path.join(root, 'examples/express-api/scripts/seed.cjs')], {
  env,
  stdio: 'inherit',
});
if (seed.status !== 0) throw new Error('Could not seed Vue test data.');
const child = fork(path.join(root, 'scripts/start-vue.cjs'), [], {
  env,
  stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
});
child.once('exit', (code) => {
  fs.rmSync(directory, { recursive: true, force: true });
  process.exitCode = code ?? 1;
});
function shutdown() {
  if (child.connected) child.send('shutdown');
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
