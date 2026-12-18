import { readFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { expect, Page, test } from '@playwright/test';
import { addMonths, currentMonth, localDate } from '../src/app/shared/finance';

const month = currentMonth();
const password = 'Sample-password-42';
const capturePath = process.env['BUDGETTRACK_SCREENSHOTS'];

async function capture(page: Page, name: string) {
  if (!capturePath) return;
  await mkdir(capturePath, { recursive: true });
  await page.screenshot({ path: `${capturePath}/${name}.png` });
}

async function go(page: Page, name: string) {
  await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true, level: 1 })).toBeVisible();
}

function dialog(page: Page) {
  return page.getByRole('dialog');
}

async function save(page: Page, button = 'Save') {
  await dialog(page).getByRole('button', { name: button, exact: true }).click();
  await expect(dialog(page)).toHaveCount(0);
}

async function chooseCategory(page: Page, category: string) {
  await dialog(page).getByLabel('Category').click();
  await page.getByRole('option', { name: category, exact: true }).click();
}

async function remove(page: Page, name: string) {
  await page.getByRole('button', { name: `Delete ${name}`, exact: true }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
}

test('all eight screens, account flows, financial forms, live calculations and CSV export', async ({ page }) => {
  test.setTimeout(100_000);
  const consoleErrors: string[] = [];
  page.on('pageerror', error => consoleErrors.push(error.message));
  const email = `hci-${randomUUID()}@example.test`;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/expenses');
  await expect(page).toHaveURL(/\/login$/);
  await capture(page, '01-login');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await page.getByRole('link', { name: 'No account? Register' }).click();
  await expect(page.getByRole('heading', { name: 'Register', exact: true })).toBeVisible();
  await capture(page, '02-register');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Enter your full name.')).toBeVisible();
  await page.getByLabel('Full name').fill('Taylor Student');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill('different-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('Passwords must match.')).toBeVisible();
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();

  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
  await expect(page.getByText('No savings goals yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Load demo data' }).click();
  await expect(page.getByText('$4,200', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('68% completed')).toBeVisible();
  await expect(page.locator('canvas')).toHaveCount(2);
  await capture(page, '03-dashboard');

  await go(page, 'Expenses');
  await expect(page.getByRole('table', { name: 'Expenses' })).toBeVisible();
  await capture(page, '04-expenses');
  await page.getByRole('button', { name: 'Add Expense' }).click();
  await dialog(page).getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Enter a name of up to 100 characters.')).toBeVisible();
  await dialog(page).getByLabel('Expense name').fill('Test coffee');
  await dialog(page).getByLabel('Amount (USD)').fill('12.50');
  await chooseCategory(page, 'Food');
  await dialog(page).getByLabel('Date').fill(localDate());
  await dialog(page).getByLabel('Repeat monthly').check();
  await save(page);
  await expect(page.getByText('$2,872.50', { exact: true })).toBeVisible();
  await page.getByLabel('Filter expenses by category').selectOption('Transport');
  await expect(page.getByText('Test coffee', { exact: true })).toHaveCount(0);
  await page.getByLabel('Filter expenses by category').selectOption('Food');
  await expect(page.getByRole('row', { name: /Test coffee.*\$12\.50.*Yes/ })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Test coffee' }).click();
  await dialog(page).getByLabel('Amount (USD)').fill('25');
  await save(page);
  await expect(page.getByText('$2,885', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Delete Test coffee' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('row', { name: /Test coffee/ })).toBeVisible();

  await go(page, 'Income');
  await expect(page.getByText('$4,200', { exact: true })).toBeVisible();
  await capture(page, '05-income');
  await page.getByRole('button', { name: 'Add Income' }).click();
  await dialog(page).getByLabel('Income source').fill('Test stipend');
  await dialog(page).getByLabel('Amount (USD)').fill('55');
  await save(page);
  await expect(page.getByText('$4,255', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Test stipend' }).click();
  await dialog(page).getByLabel('Amount (USD)').fill('100');
  await save(page);
  await expect(page.getByText('$4,300', { exact: true })).toBeVisible();

  await go(page, 'Budgets');
  await expect(page.getByRole('row', { name: /Food.*\$1,000.*\$925.*\$75/ })).toBeVisible();
  await capture(page, '06-budgets');
  await page.getByRole('button', { name: 'Create Budget' }).click();
  await chooseCategory(page, 'Food');
  await dialog(page).getByLabel('Spending limit (USD)').fill('100');
  await dialog(page).getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog(page).getByRole('alert')).toHaveText('This category already has a budget for the selected month.');
  await chooseCategory(page, 'Health');
  await save(page);
  await expect(page.getByRole('row', { name: /Health.*\$100.*\$0.*\$100/ })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Health' }).click();
  await chooseCategory(page, 'Other');
  await dialog(page).getByLabel('Spending limit (USD)').fill('150');
  const next = addMonths(month, 1);
  await dialog(page).getByLabel('Budget month').fill(next);
  await save(page);
  await expect(page.getByLabel('Budget month')).toHaveValue(next);
  await expect(page.getByRole('row', { name: /Other.*\$150/ })).toBeVisible();

  await go(page, 'Goals');
  await expect(page.getByText('$8,800', { exact: true })).toBeVisible();
  await capture(page, '07-goals');
  await page.getByRole('button', { name: 'Add Goal' }).click();
  await dialog(page).getByLabel('Goal name').fill('Test books');
  await dialog(page).getByLabel('Target amount (USD)').fill('200');
  await dialog(page).getByLabel('Saved amount (USD)').fill('20');
  await dialog(page).getByLabel('Deadline').fill(next + '-10');
  await save(page);
  await expect(page.getByText('10% saved', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Update savings for Test books' }).click();
  await dialog(page).getByLabel('Saved amount (USD)').fill('50');
  await save(page, 'Update savings');
  await expect(page.getByText('25% saved', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Edit Test books' }).click();
  await dialog(page).getByLabel('Goal name').fill('Test textbooks');
  await dialog(page).getByLabel('Target amount (USD)').fill('100');
  await save(page);
  await expect(page.getByText('50% saved', { exact: true })).toBeVisible();

  await go(page, 'Reports');
  await expect(page.getByText('$315 under budget')).toBeVisible();
  await expect(page.getByText('$8,850 of $14,600')).toBeVisible();
  await capture(page, '08-reports');
  const downloadReady = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Generate Report' }).click();
  const download = await downloadReady;
  expect(download.suggestedFilename()).toBe(`budgettrack-${month}.csv`);
  expect(await readFile((await download.path())!, 'utf8')).toContain(`${month},4300.00,2885.00,1415.00,3200.00,-315.00,8850.00,14600.00,61`);
  await page.getByLabel('Report month').fill(addMonths(month, -1));
  await expect(page.getByText('$4,070', { exact: true }).first()).toBeVisible();
  await expect(page.getByText('No budgets for this month.')).toBeVisible();
  await expect(page.getByText('No savings goals recorded for this month.')).toBeVisible();
  await page.getByLabel('Report month').fill(next);
  await expect(page.getByText('$835 over budget')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Reports', exact: true })).toBeVisible();
  await expect(page.getByText('$315 under budget')).toBeVisible();
  await go(page, 'Goals');
  await remove(page, 'Test textbooks');
  await expect(page.getByText('Test textbooks', { exact: true })).toHaveCount(0);
  await go(page, 'Budgets');
  await page.getByLabel('Budget month').fill(next);
  await remove(page, 'Other');
  await expect(page.getByText('No budgets for this month. Create a budget to set a spending limit.')).toBeVisible();
  await go(page, 'Income');
  await remove(page, 'Test stipend');
  await expect(page.getByText('$4,200', { exact: true })).toBeVisible();
  await go(page, 'Expenses');
  await remove(page, 'Test coffee');
  await expect(page.getByText('$2,860', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password', { exact: true }).fill('incorrect-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('alert')).toHaveText('The email or password is incorrect.');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByText('68% completed')).toBeVisible();
  await page.goto('/register');
  await expect(page).toHaveURL(/\/dashboard$/);
  expect(consoleErrors).toEqual([]);
});

test('registration rejects a duplicate email and mobile navigation stays usable', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const email = `mobile-${randomUUID()}@example.test`;
  await page.goto('/register');
  for (let attempt = 0; attempt < 2; attempt++) {
    await page.getByLabel('Full name').fill('Mobile Student');
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByLabel('Confirm password').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    if (attempt === 0) {
      await expect(page).toHaveURL(/\/dashboard$/);
      await go(page, 'Expenses');
      await expect(page.getByText('No expenses yet. Add an expense to get started.')).toBeVisible();
      expect(await page.locator('body').evaluate(body => body.scrollWidth)).toBe(390);
      await page.getByRole('button', { name: 'Log out' }).click();
      await page.getByRole('link', { name: 'No account? Register' }).click();
    }
  }
  await expect(page.getByRole('alert')).toHaveText('An account already exists for that email.');
});

test('loading and error states recover when Firestore reconnects', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel('Full name').fill('Connection Test');
  await page.getByLabel('Email').fill(`offline-${randomUUID()}@example.test`);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByText('No savings goals yet.')).toBeVisible();
  const listen = '**/google.firestore.v1.Firestore/Listen/channel?**';
  await page.route(listen, route => route.abort());
  await page.reload();
  await expect(page.getByText('Loading dashboard…')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('Check your connection and try again.', { timeout: 12_000 });
  await page.unroute(listen);
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByText('No savings goals yet.')).toBeVisible({ timeout: 12_000 });
});
