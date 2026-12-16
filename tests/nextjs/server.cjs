const assert = require('node:assert/strict');
const path = require('node:path');
const net = require('node:net');
const { fork, spawnSync } = require('node:child_process');

const application = path.resolve(__dirname, '../../examples/nextjs');

async function startNext(directory, port, seed = false) {
  await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(port, '127.0.0.1', () => probe.close(resolve));
  });
  const mode = process.env.NEXT_EXAMPLE_TEST_MODE || 'start';
  const env = {
    ...process.env,
    DATABASE_FILE: path.join(directory, 'notebook.sqlite'),
    NEXT_TELEMETRY_DISABLED: '1',
    NODE_ENV: mode === 'dev' ? 'development' : 'production',
  };
  delete env.FORCE_COLOR;
  delete env.NO_COLOR;
  if (seed) {
    const result = spawnSync(process.execPath, ['--conditions=react-server', 'scripts/seed.ts'], {
      cwd: application,
      env,
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
  }
  const child = fork(
    path.join(__dirname, 'next-process.cjs'),
    [mode, '--hostname', '127.0.0.1', '--port', String(port)],
    {
      cwd: application,
      env,
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
    },
  );
  let output = '';
  let stderr = '';
  child.stdout.on('data', (data) => {
    output += data;
  });
  child.stderr.on('data', (data) => {
    stderr += data;
  });
  const exited = new Promise((resolve) => child.once('exit', (code, signal) => resolve({ code, signal })));
  const url = `http://127.0.0.1:${port}`;

  async function stop() {
    if (child.connected) child.send('shutdown');
    const timer = setTimeout(() => child.kill(), 10000);
    try {
      const result = await exited;
      assert.equal(result.code, mode === 'dev' ? 0 : 143, output + stderr);
      assert.equal(result.signal, null);
      assert.equal(stderr, '');
    } finally {
      clearTimeout(timer);
    }
  }

  try {
    const deadline = Date.now() + 25000;
    while (Date.now() < deadline) {
      if (child.exitCode !== null) throw new Error(output + stderr);
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
        await response.arrayBuffer();
        if (response.ok) return { url, stop };
      } catch {
        /* Wait for the process to bind its own port. */
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`Next did not become ready: ${output}${stderr}`);
  } catch (error) {
    await stop();
    throw error;
  }
}

module.exports = { startNext };
