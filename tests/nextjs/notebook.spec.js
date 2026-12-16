const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { test, expect } = require('@playwright/test');
const { startNext } = require('./server.cjs');

let directory;
let server;
test.beforeAll(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), 'caminte-next-browser-'));
  server = await startNext(directory, 3201, true);
});
test.afterAll(async () => {
  if (server) await server.stop();
  if (directory) await fs.rm(directory, { recursive: true, force: true });
});

async function createProject(page, name) {
  const form = page.locator('.new-project');
  if (!(await form.getByLabel('Project name', { exact: true }).isVisible()))
    await form.locator('summary').click();
  await form.getByLabel('Project name', { exact: true }).fill(name);
  await form.getByLabel('Description').fill('Created by a real Server Action.');
  await form.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
}

test('Server Actions handle CRUD, validation, filtering and pagination', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(server.url);
  await expect(page.getByRole('heading', { name: 'The next chapter', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Next page' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByRole('link', { name: 'Previous page' }).click();

  await page.locator('.new-project summary').click();
  await page.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page.locator('.new-project').getByRole('alert')).toHaveText(
    'name must be between 1 and 100 characters.',
  );
  await createProject(page, 'Next browser project');
  await page.locator('.project-settings summary').click();
  const settings = page.locator('.project-settings');
  await settings.getByLabel('Project name', { exact: true }).fill('Next browser updated');
  await settings.getByRole('button', { name: 'Save project', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Next browser updated', exact: true })).toBeVisible();

  const addTask = page.locator('.add-task');
  await addTask.getByRole('button', { name: 'Add task', exact: true }).click();
  await expect(addTask.getByRole('alert')).toHaveText('title must be between 1 and 200 characters.');
  await addTask.getByLabel('Task title', { exact: true }).fill('Write a Next guide');
  await addTask.getByRole('button', { name: 'Add task', exact: true }).click();
  let row = page.locator('.task-list > li').filter({ hasText: 'Write a Next guide' });
  await row.locator('summary').click();
  await row.getByLabel('Task title', { exact: true }).fill('Publish the Next guide');
  await row.getByRole('button', { name: 'Save task', exact: true }).click();
  row = page.locator('.task-list > li').filter({ hasText: 'Publish the Next guide' });
  await row.getByRole('button', { name: 'Mark done', exact: true }).click();
  await expect(row.getByRole('button', { name: 'Reopen', exact: true })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Task status' })
    .getByRole('link', { name: /^To do/ })
    .click();
  await expect(page.getByText('No tasks match this filter.')).toBeVisible();
  await page.getByRole('navigation', { name: 'Task status' }).getByRole('link', { name: /^Done/ }).click();
  await expect(page.getByText('Publish the Next guide', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Next browser updated', exact: true })).toBeVisible();

  row = page.locator('.task-list > li').filter({ hasText: 'Publish the Next guide' });
  await row.locator('summary').click();
  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: 'Delete task', exact: true }).click();
  await expect(page.getByText('Publish the Next guide', { exact: true })).toHaveCount(0);
  await page.locator('.project-settings summary').click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByRole('button', { name: 'Delete project', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The next chapter', exact: true })).toBeVisible();
  await expect(page.getByText('Start the next chapter', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('fresh database, restart persistence and task ownership checks', async ({ page }) => {
  const freshDirectory = await fs.mkdtemp(path.join(os.tmpdir(), 'caminte-next-persist-'));
  let fresh;
  try {
    fresh = await startNext(freshDirectory, 3202);
    await page.goto(fresh.url);
    await expect(page.getByRole('heading', { name: 'Your next idea belongs here.' })).toBeVisible();
    await createProject(page, 'Persistent Next project');
    const firstUrl = page.url();
    await page.locator('.add-task').getByLabel('Task title').fill('A persistent task');
    await page.getByRole('button', { name: 'Add task', exact: true }).click();
    await expect(page.getByText('A persistent task', { exact: true })).toBeVisible();
    await createProject(page, 'Another Next project');
    const otherId = new URL(page.url()).searchParams.get('project');
    await page.goto(firstUrl);
    const row = page.locator('.task-list > li').filter({ hasText: 'A persistent task' });
    await row.locator('summary').click();
    await row.getByLabel('Task title', { exact: true }).fill('Wrong project update');
    await row
      .locator('form')
      .filter({ has: page.getByRole('button', { name: 'Save task', exact: true }) })
      .locator('input[name="projectId"]')
      .evaluate((input, value) => {
        input.value = value;
      }, otherId);
    await row.getByRole('button', { name: 'Save task', exact: true }).click();
    await expect(row.getByRole('alert')).toHaveText('Task not found in this project.');

    await fresh.stop();
    fresh = undefined;
    fresh = await startNext(freshDirectory, 3202);
    await page.goto(firstUrl);
    await expect(page.getByRole('heading', { name: 'Persistent Next project', exact: true })).toBeVisible();
    await expect(page.getByText('A persistent task', { exact: true })).toBeVisible();
    await expect(page.getByText('Wrong project update', { exact: true })).toHaveCount(0);
    await fresh.stop();
    fresh = undefined;
    await fs.rename(path.join(freshDirectory, 'notebook.sqlite'), path.join(freshDirectory, 'closed.sqlite'));
  } finally {
    if (fresh) await fresh.stop();
    await fs.rm(freshDirectory, { recursive: true, force: true });
  }
});

test('mobile layout, invalid URL and screenshot', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${server.url}/?project=2&status=open`);
  await expect(page.getByRole('heading', { name: 'Weekend ideas', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/nextjs-mobile.png', fullPage: true });
  await page.goto(`${server.url}/?project=invalid`);
  await expect(page.getByRole('link', { name: 'Back to the notebook' })).toBeVisible();
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute('content', 'noindex');
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto(server.url);
  await expect(page.getByText('Start the next chapter', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/nextjs-desktop.png', fullPage: true });
});

test('Server Component includes database rows in the HTTP HTML', async ({ request }) => {
  const first = await request.get(server.url);
  expect(first.ok()).toBe(true);
  const html = await first.text();
  expect(html).toContain('<h2 id="project-heading">The next chapter</h2>');
  expect(html).toContain('<span class="task-title">Start the next chapter</span>');
  const other = await request.get(`${server.url}/?project=2`);
  expect(await other.text()).toContain('<span class="task-title">Follow an interesting idea</span>');
});
