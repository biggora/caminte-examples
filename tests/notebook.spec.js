const { test, expect } = require('@playwright/test');

test('project and task CRUD, validation, filtering and session preferences', async ({ page }) => {
  const failures = [];
  page.on('pageerror', (error) => failures.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'The first release', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /^All tasks/ }).click();
  await expect(page.getByText('Ship something useful', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next page' })).toBeEnabled();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Previous page' }).click();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();

  await page.getByRole('button', { name: 'New project', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(dialog.getByText('name must be between 1 and 100 characters.')).toBeVisible();
  await dialog.getByLabel('Project name').fill('Browser test project');
  await dialog.getByLabel('A little context').fill('Created through the real API.');
  await dialog.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Browser test project', exact: true })).toBeVisible();
  await expect(page.getByText('A fresh page.')).toBeVisible();

  await page.getByRole('button', { name: 'Edit project', exact: true }).click();
  await dialog.getByLabel('Project name').fill('Browser test updated');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { name: 'Browser test updated', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'New task', exact: true }).click();
  await dialog.getByLabel('Task title').fill('Ship the browser test');
  await dialog.getByRole('button', { name: 'Create task', exact: true }).click();
  await expect(page.getByText('Ship the browser test', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Ship the browser test', exact: true }).click();
  await dialog.getByLabel('Task title').fill('Ship the complete browser test');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('checkbox', { name: 'Complete Ship the complete browser test', exact: true }).check();
  await expect(
    page.getByRole('checkbox', { name: 'Reopen Ship the complete browser test', exact: true }),
  ).toBeChecked();
  await page.getByRole('button', { name: 'To do', exact: false }).click();
  await expect(page.getByText('A little breathing room.')).toBeVisible();
  await page.getByRole('button', { name: /^Done/ }).click();
  await expect(page.getByText('Ship the complete browser test', { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Browser test updated', exact: true })).toBeVisible();
  await expect(page.getByText('Ship the complete browser test', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Forget project selection' }).click();
  await expect(page.getByRole('heading', { name: 'The first release', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Browser test updated/ }).click();
  await page.getByRole('button', { name: 'Delete Ship the complete browser test', exact: true }).click();
  await dialog.getByRole('button', { name: 'Delete task', exact: true }).click();
  await expect(page.getByText('A fresh page.')).toBeVisible();
  await page.getByRole('button', { name: 'Delete project', exact: true }).click();
  await dialog.getByRole('button', { name: 'Delete project', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The first release', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /Browser test updated/ })).toHaveCount(0);
  expect(failures).toEqual([]);
});

test('mobile navigation and task dialog fit a narrow screen', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'The first release', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Your projects', exact: true }).click();
  await page.getByRole('button', { name: /Weekend reading/ }).click();
  await expect(page.getByRole('heading', { name: 'Weekend reading', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Projects' })).toBeHidden();
  await page.getByRole('button', { name: 'New task', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/notebook-mobile.png', fullPage: true, animations: 'disabled' });
});

test('desktop screenshot and production assets load without console errors', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  const failures = [];
  page.on('console', (message) => {
    if (message.type() === 'error') failures.push(message.text());
  });
  await page.goto('/');
  await expect(page.getByText('Ship something useful', { exact: true })).toBeVisible();
  await page.screenshot({
    path: 'test-results/notebook-desktop.png',
    fullPage: true,
    animations: 'disabled',
  });
  expect(failures).toEqual([]);
});
