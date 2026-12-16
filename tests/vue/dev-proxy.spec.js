const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { test, expect } = require('@playwright/test');
const { createApplication } = require('../../examples/express-api/src/app.cjs');

test('Vite development proxy supports Vue writes and cookie preferences', async ({ page }) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'caminte-vue-proxy-'));
  const application = await createApplication({
    databaseFile: path.join(directory, 'projects.sqlite'),
    sessionSecret: 'vue-vite-dev-proxy-session-secret',
  });
  const server = application.app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { createServer } = await import('vite');
  const root = path.resolve(__dirname, '../../examples/vue-vite');
  const vite = await createServer({
    root,
    configFile: path.join(root, 'vite.config.ts'),
    server: { port: 0, proxy: { '/api': { target: `http://127.0.0.1:${server.address().port}` } } },
  });
  try {
    await vite.listen();
    await page.goto(`http://127.0.0.1:${vite.httpServer.address().port}`);
    await expect(page.getByRole('heading', { name: 'Your next idea belongs here.' })).toBeVisible();
    await page.getByRole('button', { name: 'Create your first project', exact: true }).click();
    await page.getByLabel('Project name').fill('Vue proxy project');
    await page.getByRole('button', { name: 'Create project', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Vue proxy project', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Vue proxy project', exact: true })).toBeVisible();
    const preference = await page.evaluate(async () => (await fetch('/api/session')).json());
    expect(preference.selectedProjectId).toBeTruthy();
    const cookies = await page.context().cookies();
    expect(cookies.find((cookie) => cookie.name === 'caminte.examples.sid')?.httpOnly).toBe(true);
  } finally {
    await vite.close();
    await new Promise((resolve) => server.close(resolve));
    await application.close();
    await fs.rm(directory, { recursive: true, force: true });
  }
});
