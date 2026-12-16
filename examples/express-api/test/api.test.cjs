const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { fork } = require('node:child_process');
const { promisify } = require('node:util');
const { test } = require('node:test');
const CaminteStore = require('connect-caminte')(require('express-session'));
const { createApplication } = require('../src/app.cjs');
const { openDatabase } = require('../src/database.cjs');

const sessionSecret = 'test-secret-with-more-than-thirty-two-characters';

async function fixture(t) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'caminte-example-api-'));
  const databaseFile = path.join(directory, 'projects.sqlite');
  const application = await createApplication({
    databaseFile,
    sessionDatabaseFile: path.join(directory, 'preferences', 'sessions.sqlite'),
    sessionSecret,
  });
  const server = application.app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => (error ? reject(error) : resolve())));
    await application.close();
    await fs.rm(directory, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    databaseFile,
    async request(url, method = 'GET', body, headers = {}) {
      const response = await fetch(base + url, {
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = response.status === 204 ? null : await response.json();
      return { status: response.status, data, cookie: response.headers.get('set-cookie')?.split(';')[0] };
    },
  };
}

test('projects and tasks support CRUD, validation and parent ownership', async (t) => {
  const { request } = await fixture(t);
  const project = await request('/api/projects', 'POST', { name: 'Example', description: 'First project' });
  assert.equal(project.status, 201);
  assert.equal(project.data.name, 'Example');
  assert.ok(project.data.createdAt);
  const id = project.data.id;
  assert.equal((await request('/api/projects')).data.length, 1);
  assert.equal(
    (await request(`/api/projects/${id}`, 'PATCH', { name: 'Updated', description: '' })).data.name,
    'Updated',
  );

  const invalid = await request('/api/projects', 'POST', { name: '   ' });
  assert.equal(invalid.status, 422);
  assert.ok(invalid.data.fields.name);
  assert.equal((await request('/api/projects', 'POST', { name: 42 })).status, 422);
  assert.equal((await request('/api/projects', 'POST', { name: 'x'.repeat(101) })).status, 422);

  const task = await request(`/api/projects/${id}/tasks`, 'POST', {
    title: 'Build it',
    completed: true,
    projectId: 999,
  });
  assert.equal(task.status, 201);
  assert.equal(task.data.completed, false);
  assert.equal(task.data.projectId, id);
  const taskUrl = `/api/projects/${id}/tasks/${task.data.id}`;
  const changed = await request(taskUrl, 'PATCH', { title: 'Built it', completed: true });
  assert.equal(changed.data.completed, true);
  assert.equal(changed.data.title, 'Built it');
  assert.equal((await request(taskUrl, 'PATCH', { completed: 'false' })).status, 422);
  assert.equal((await request(`/api/projects/${id}/tasks`, 'POST', { title: '' })).status, 422);

  const other = await request('/api/projects', 'POST', { name: 'Another project' });
  assert.equal(
    (
      await request(`/api/projects/${other.data.id}/tasks/${task.data.id}`, 'PATCH', {
        title: 'Wrong parent',
      })
    ).status,
    404,
  );
  assert.equal((await request(taskUrl, 'DELETE')).status, 204);
  assert.equal((await request(`/api/projects/${id}/tasks`)).data.total, 0);

  await request(`/api/projects/${id}/tasks`, 'POST', { title: 'Remove with project' });
  assert.equal((await request(`/api/projects/${id}`, 'DELETE')).status, 204);
  assert.equal((await request(`/api/projects/${id}/tasks`)).status, 404);
});

test('filtering and pagination use database conditions and return counts', async (t) => {
  const { request } = await fixture(t);
  const { data: project } = await request('/api/projects', 'POST', { name: 'Pagination' });
  for (let index = 0; index < 10; index++) {
    const { data: task } = await request(`/api/projects/${project.id}/tasks`, 'POST', {
      title: `Task ${index}`,
    });
    if (index < 3)
      await request(`/api/projects/${project.id}/tasks/${task.id}`, 'PATCH', { completed: true });
  }
  const first = (await request(`/api/projects/${project.id}/tasks`)).data;
  const second = (await request(`/api/projects/${project.id}/tasks?page=2`)).data;
  assert.equal(first.items.length, 8);
  assert.equal(second.items.length, 2);
  assert.equal(first.total, 10);
  assert.equal(first.completed, 3);
  assert.notEqual(first.items[0].id, second.items[0].id);
  assert.equal((await request(`/api/projects/${project.id}/tasks?status=open`)).data.total, 7);
  assert.equal((await request(`/api/projects/${project.id}/tasks?status=done`)).data.total, 3);
  assert.equal((await request(`/api/projects/${project.id}/tasks?status=invalid`)).status, 400);
  assert.equal((await request(`/api/projects/${project.id}/tasks?page=-1`)).status, 400);
  assert.equal((await request('/api/projects/abc/tasks')).status, 400);
});

test('connect-caminte saves preferences with a cookie and clears them on logout', async (t) => {
  const { request } = await fixture(t);
  const { data: project } = await request('/api/projects', 'POST', { name: 'Preferences' });
  const saved = await request('/api/session', 'PUT', { selectedProjectId: project.id });
  assert.equal(saved.status, 200);
  assert.ok(saved.cookie);
  const headers = { Cookie: saved.cookie };
  assert.equal((await request('/api/session', 'GET', undefined, headers)).data.selectedProjectId, project.id);
  assert.equal((await request('/api/session')).data.selectedProjectId, null);
  assert.equal((await request('/api/session', 'PUT', { selectedProjectId: 999 })).status, 404);
  assert.equal((await request('/api/session', 'DELETE', undefined, headers)).status, 204);
  assert.equal((await request('/api/session', 'GET', undefined, headers)).data.selectedProjectId, null);
});

test('deleting a selected project removes its tasks and session preference', async (t) => {
  const { request, databaseFile } = await fixture(t);
  const { data: project } = await request('/api/projects', 'POST', { name: 'Temporary' });
  const { data: otherProject } = await request('/api/projects', 'POST', { name: 'Keep this project' });
  await request(`/api/projects/${otherProject.id}/tasks`, 'POST', { title: 'Keep this task' });
  await request(`/api/projects/${project.id}/tasks`, 'POST', { title: 'Temporary task' });
  const { cookie } = await request('/api/session', 'PUT', { selectedProjectId: project.id });
  await request(`/api/projects/${project.id}`, 'DELETE', undefined, { Cookie: cookie });
  assert.equal(
    (await request('/api/session', 'GET', undefined, { Cookie: cookie })).data.selectedProjectId,
    null,
  );
  const db = await openDatabase(databaseFile);
  try {
    assert.equal(await db.Task.count({ projectId: project.id }), 0);
    assert.equal(await db.Task.count({ projectId: otherProject.id }), 1);
  } finally {
    await db.schema.disconnect();
  }
});

test('API returns useful errors and rejects cross-origin writes', async (t) => {
  const { request } = await fixture(t);
  assert.equal((await request('/api/missing')).status, 404);
  assert.equal(
    (await request('/api/projects', 'POST', { name: 'Foreign' }, { Origin: 'https://other.example' })).status,
    403,
  );
  const health = await request('/api/health');
  assert.deepEqual(health.data, { status: 'ok', database: 'sqlite3', sessions: 'sqlite3' });
});

test('SQLite sessions support immediate operations and concurrent/repeated shutdown', async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'caminte-example-store-'));
  const database = path.join(directory, 'sessions.sqlite');
  const store = new CaminteStore({ driver: 'sqlite3', db: { database }, clear_interval: 0 });
  const errors = [];
  store.on('error', (error) => errors.push(error));
  t.after(async () => {
    await promisify(store.close).call(store);
    await fs.rm(directory, { recursive: true, force: true });
  });

  const sid = 'abcdefghijklmnop';
  assert.equal(await promisify(store.get).call(store, sid), null);
  await promisify(store.set).call(store, sid, {
    selectedProjectId: 42,
    cookie: { maxAge: 60000, expires: new Date(Date.now() + 60000) },
  });
  assert.equal((await promisify(store.get).call(store, sid)).selectedProjectId, 42);
  await Promise.all([promisify(store.shutdown).call(store), promisify(store.close).call(store)]);
  await promisify(store.close).call(store);
  await fs.rename(database, path.join(directory, 'closed.sqlite'));

  const immediate = new CaminteStore({
    driver: 'sqlite3',
    db: { database: path.join(directory, 'immediate.sqlite') },
    clear_interval: 0,
  });
  immediate.on('error', (error) => errors.push(error));
  await Promise.all([
    promisify(immediate.shutdown).call(immediate),
    promisify(immediate.close).call(immediate),
  ]);
  assert.deepEqual(errors, []);
});

test(
  'SQLite data and sessions survive separate processes; logout persists; shutdown exits cleanly',
  { timeout: 30000 },
  async (t) => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'caminte-example-process-'));
    const processes = [];
    t.after(async () => {
      for (const worker of processes) if (worker.child.connected) await worker.stop();
      await fs.rm(directory, { recursive: true, force: true });
    });

    async function start() {
      const child = fork(path.resolve(__dirname, '../src/server.cjs'), [], {
        env: {
          ...process.env,
          HOST: '127.0.0.1',
          PORT: '0',
          SESSION_SECRET: sessionSecret,
          DATABASE_FILE: path.join(directory, 'data.sqlite'),
          SESSION_DATABASE_FILE: path.join(directory, 'sessions.sqlite'),
        },
        stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      });
      let stderr = '';
      child.stderr.on('data', (data) => {
        stderr += data;
      });
      child.stdout.resume();
      const exited = once(child, 'exit');
      const [message] = await Promise.race([
        once(child, 'message'),
        exited.then(() => {
          throw new Error(`Server exited before listening: ${stderr}`);
        }),
      ]);
      const worker = {
        child,
        url: `http://127.0.0.1:${message.port}`,
        async stop() {
          child.send('shutdown');
          const [code, signal] = await exited;
          assert.equal(code, 0);
          assert.equal(signal, null);
          assert.equal(stderr, '');
        },
      };
      processes.push(worker);
      return worker;
    }

    const first = await start();
    const created = await fetch(`${first.url}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Persistent project' }),
    });
    assert.equal(created.status, 201);
    const project = await created.json();
    const preference = await fetch(`${first.url}/api/session`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ selectedProjectId: project.id }),
    });
    const cookie = preference.headers.get('set-cookie').split(';')[0];
    assert.equal(preference.status, 200);
    await preference.arrayBuffer();
    await first.stop();

    const second = await start();
    const projects = await (await fetch(`${second.url}/api/projects`)).json();
    assert.equal(projects[0].name, 'Persistent project');
    const preferences = await (
      await fetch(`${second.url}/api/session`, { headers: { Cookie: cookie } })
    ).json();
    assert.equal(preferences.selectedProjectId, project.id);
    const logout = await fetch(`${second.url}/api/session`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(logout.status, 204);
    await logout.arrayBuffer();
    await second.stop();

    const third = await start();
    const afterLogout = await (
      await fetch(`${third.url}/api/session`, { headers: { Cookie: cookie } })
    ).json();
    assert.equal(afterLogout.selectedProjectId, null);
    await third.stop();
    await fs.rename(path.join(directory, 'data.sqlite'), path.join(directory, 'closed.sqlite'));
    await fs.rename(path.join(directory, 'sessions.sqlite'), path.join(directory, 'closed-sessions.sqlite'));
  },
);
