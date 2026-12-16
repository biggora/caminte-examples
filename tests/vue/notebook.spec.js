const { test, expect } = require('@playwright/test');

test('Vue CRUD, server validation, pagination and session preferences', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page).toHaveTitle('A little perspective · CaminteJS');
  await expect(page.getByRole('heading', { name: 'The first release', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next page' })).toBeEnabled();
  await page.getByRole('button', { name: 'Next page' }).click();
  await expect(page.getByText('Page 2 of 2')).toBeVisible();
  await page.getByRole('button', { name: 'Previous page' }).click();
  await expect(page.getByText('Page 1 of 2')).toBeVisible();

  await page.getByRole('button', { name: 'New project', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(dialog.getByText('name must be between 1 and 100 characters.')).toBeVisible();
  await dialog.getByLabel('Project name').fill('Vue browser project');
  await dialog.getByLabel('A little context').fill('Created through the real Caminte API.');
  await dialog.getByRole('button', { name: 'Create project', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Vue browser project', exact: true })).toBeVisible();
  await expect(page.getByText('A fresh page.')).toBeVisible();

  await page.getByRole('button', { name: 'Edit project', exact: true }).click();
  await dialog.getByLabel('Project name').fill('Vue browser updated');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('heading', { name: 'Vue browser updated', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'New task', exact: true }).click();
  await dialog.getByRole('button', { name: 'Create task', exact: true }).click();
  await expect(dialog.getByText('title must be between 1 and 200 characters.')).toBeVisible();
  await dialog.getByLabel('Task title').fill('Write a Vue guide');
  await dialog.getByRole('button', { name: 'Create task', exact: true }).click();
  await expect(page.getByText('Write a Vue guide', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Write a Vue guide', exact: true }).click();
  await dialog.getByLabel('Task title').fill('Publish the Vue guide');
  await dialog.getByRole('button', { name: 'Save changes' }).click();
  await page.getByRole('checkbox', { name: 'Complete Publish the Vue guide', exact: true }).check();
  await expect(
    page.getByRole('checkbox', { name: 'Reopen Publish the Vue guide', exact: true }),
  ).toBeChecked();
  await page.getByRole('button', { name: /^To do/ }).click();
  await expect(page.getByText('A little breathing room.')).toBeVisible();
  await page.getByRole('button', { name: /^Done/ }).click();
  await expect(page.getByText('Publish the Vue guide', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Vue browser updated', exact: true })).toBeVisible();
  await expect(page.getByText('Publish the Vue guide', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Forget project selection' }).click();
  await expect(page.getByRole('heading', { name: 'The first release', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Vue browser updated/ }).click();
  await page.getByRole('button', { name: 'Delete Publish the Vue guide', exact: true }).click();
  await dialog.getByRole('button', { name: 'Delete task', exact: true }).click();
  await expect(page.getByText('A fresh page.')).toBeVisible();
  await page.getByRole('button', { name: 'Delete project', exact: true }).click();
  await dialog.getByRole('button', { name: 'Delete project', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'The first release', exact: true })).toBeVisible();
  await expect(page.getByText('Ship something useful', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Vue rolls back a failed task write and ignores an obsolete read', async ({ page }) => {
  await page.goto('/');
  const checkbox = page.getByRole('checkbox', { name: 'Complete Ship something useful', exact: true });
  await expect(checkbox).toBeEnabled();
  await page.route(/\/api\/projects\/\d+\/tasks\/\d+$/, async (route) => {
    if (route.request().method() === 'PATCH')
      await route.fulfill({ status: 503, json: { error: 'Could not save this task.' } });
    else await route.continue();
  });
  await checkbox.check();
  await expect(page.getByRole('alert')).toHaveText(/Could not save this task/);
  await expect(checkbox).not.toBeChecked();
  await page.unrouteAll();

  let release;
  let seen;
  let finished;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  const requestSeen = new Promise((resolve) => {
    seen = resolve;
  });
  const responseFinished = new Promise((resolve) => {
    finished = resolve;
  });
  await page.route(/\/api\/projects\/\d+\/tasks\?status=open&page=1$/, async (route) => {
    seen();
    try {
      const response = await route.fetch();
      await gate;
      await route.fulfill({ response });
    } finally {
      finished();
    }
  });
  try {
    await page.getByRole('button', { name: /^To do/ }).click();
    await requestSeen;
    await page.getByRole('button', { name: /^Done/ }).click();
    await expect(page.getByText('Define the project and task models', { exact: true })).toBeVisible();
    release();
    await responseFinished;
    await expect(page.getByText('Define the project and task models', { exact: true })).toBeVisible();
    await expect(page.getByText('Ship something useful', { exact: true })).toHaveCount(0);
  } finally {
    release();
  }
});

test('Vue mobile dialog, focus and production screenshots', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'The first release', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Your projects', exact: true }).click();
  await page.getByRole('button', { name: /Weekend reading/ }).click();
  await expect(page.getByRole('heading', { name: 'Weekend reading', exact: true })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Projects' })).toBeHidden();
  await page.getByRole('button', { name: 'New task', exact: true }).click();
  await expect(page.getByRole('dialog').getByLabel('Task title')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/vue-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.getByRole('button', { name: /The first release/ }).click();
  await expect(page.getByText('Ship something useful', { exact: true })).toBeVisible();
  await page.screenshot({ path: 'test-results/vue-desktop.png', fullPage: true });
  expect(errors).toEqual([]);
});
