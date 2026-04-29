import { test, expect, Page } from '@playwright/test';

const BASE = 'http://localhost:3000';

// Helper: clear all localStorage for a clean state
async function clearStorage(page: Page) {
  await page.goto(BASE + '/login');
  await page.evaluate(() => localStorage.clear());
}

// Helper: sign up a user programmatically via localStorage
async function seedUser(page: Page, email: string, password: string, userId = 'e2e-user-1') {
  await page.evaluate(
    ({ email, password, userId }) => {
      const users = JSON.parse(localStorage.getItem('habit-tracker-users') || '[]');
      const exists = users.find((u: { email: string }) => u.email === email);
      if (!exists) {
        users.push({ id: userId, email, password, createdAt: new Date().toISOString() });
        localStorage.setItem('habit-tracker-users', JSON.stringify(users));
      }
    },
    { email, password, userId }
  );
}

// Helper: seed a session
async function seedSession(page: Page, userId: string, email: string) {
  await page.evaluate(
    ({ userId, email }) => {
      localStorage.setItem('habit-tracker-session', JSON.stringify({ userId, email }));
    },
    { userId, email }
  );
}

// Helper: sign up via UI
async function signUpViaUI(page: Page, email: string, password: string) {
  await page.goto(BASE + '/signup');
  await page.getByTestId('auth-signup-email').fill(email);
  await page.getByTestId('auth-signup-password').fill(password);
  await page.getByTestId('auth-signup-submit').click();
  await page.waitForURL('**/dashboard');
}

test.describe('Habit Tracker app', () => {
  test.beforeEach(async ({ page }) => {
    await clearStorage(page);
  });

  test('shows the splash screen and redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto(BASE + '/');
    await expect(page.getByTestId('splash-screen')).toBeVisible();
    await page.waitForURL('**/login', { timeout: 5000 });
    expect(page.url()).toContain('/login');
  });

  test('redirects authenticated users from / to /dashboard', async ({ page }) => {
    await page.goto(BASE + '/login');
    await seedUser(page, 'auth@test.com', 'pass123');
    await seedSession(page, 'e2e-user-1', 'auth@test.com');

    await page.goto(BASE + '/');
    await expect(page.getByTestId('splash-screen')).toBeVisible();
    await page.waitForURL('**/dashboard', { timeout: 5000 });
    expect(page.url()).toContain('/dashboard');
  });

  test('prevents unauthenticated access to /dashboard', async ({ page }) => {
    await page.goto(BASE + '/dashboard');
    await page.waitForURL('**/login', { timeout: 5000 });
    expect(page.url()).toContain('/login');
  });

  test('signs up a new user and lands on the dashboard', async ({ page }) => {
    await signUpViaUI(page, 'newuser@test.com', 'password123');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    expect(page.url()).toContain('/dashboard');
  });

  test('logs in an existing user and loads only that user\'s habits', async ({ page }) => {
    // Seed user 1 with a habit
    await page.goto(BASE + '/login');
    await seedUser(page, 'user1@test.com', 'pass1', 'u1');
    await seedUser(page, 'user2@test.com', 'pass2', 'u2');

    const habits = [
      {
        id: 'h1',
        userId: 'u1',
        name: 'User One Habit',
        description: '',
        frequency: 'daily',
        createdAt: new Date().toISOString(),
        completions: [],
      },
      {
        id: 'h2',
        userId: 'u2',
        name: 'User Two Habit',
        description: '',
        frequency: 'daily',
        createdAt: new Date().toISOString(),
        completions: [],
      },
    ];
    await page.evaluate((h) => {
      localStorage.setItem('habit-tracker-habits', JSON.stringify(h));
    }, habits);

    // Log in as user1
    await page.goto(BASE + '/login');
    await page.getByTestId('auth-login-email').fill('user1@test.com');
    await page.getByTestId('auth-login-password').fill('pass1');
    await page.getByTestId('auth-login-submit').click();
    await page.waitForURL('**/dashboard');

    // Should see user1's habit but not user2's
    await expect(page.getByTestId('habit-card-user-one-habit')).toBeVisible();
    await expect(page.getByTestId('habit-card-user-two-habit')).not.toBeVisible();
  });

  test('creates a habit from the dashboard', async ({ page }) => {
    await signUpViaUI(page, 'create@test.com', 'pass123');

    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    await page.getByTestId('create-habit-button').click();
    await expect(page.getByTestId('habit-form')).toBeVisible();

    await page.getByTestId('habit-name-input').fill('Drink Water');
    await page.getByTestId('habit-description-input').fill('Stay hydrated daily');
    await page.getByTestId('habit-save-button').click();

    await expect(page.getByTestId('habit-card-drink-water')).toBeVisible();
  });

  test('completes a habit for today and updates the streak', async ({ page }) => {
    await signUpViaUI(page, 'streak@test.com', 'pass123');

    await page.getByTestId('create-habit-button').click();
    await page.getByTestId('habit-name-input').fill('Exercise');
    await page.getByTestId('habit-save-button').click();
    await expect(page.getByTestId('habit-card-exercise')).toBeVisible();

    // Initial streak = 0
    await expect(page.getByTestId('habit-streak-exercise')).toContainText('0');

    // Complete the habit
    await page.getByTestId('habit-complete-exercise').click();

    // Streak should update to 1
    await expect(page.getByTestId('habit-streak-exercise')).toContainText('1');
  });

  test('persists session and habits after page reload', async ({ page }) => {
    await signUpViaUI(page, 'persist@test.com', 'pass123');

    await page.getByTestId('create-habit-button').click();
    await page.getByTestId('habit-name-input').fill('Read Daily');
    await page.getByTestId('habit-save-button').click();
    await expect(page.getByTestId('habit-card-read-daily')).toBeVisible();

    // Reload the page
    await page.reload();

    // Should still be on dashboard with habits
    await expect(page.getByTestId('dashboard-page')).toBeVisible();
    await expect(page.getByTestId('habit-card-read-daily')).toBeVisible();
  });

  test('logs out and redirects to /login', async ({ page }) => {
    await signUpViaUI(page, 'logout@test.com', 'pass123');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();

    await page.getByTestId('auth-logout-button').click();
    await page.waitForURL('**/login', { timeout: 5000 });
    expect(page.url()).toContain('/login');
  });

  test('loads the cached app shell when offline after the app has been loaded once', async ({ page }) => {
    // First load to prime the service worker cache
    await signUpViaUI(page, 'offline@test.com', 'pass123');
    await expect(page.getByTestId('dashboard-page')).toBeVisible();

    // Wait briefly for SW to cache
    await page.waitForTimeout(2000);

    // Go offline
    await page.context().setOffline(true);

    // Reload — should not hard crash (app shell should be served from cache)
    await page.reload({ waitUntil: 'domcontentloaded' });

    // The page should render something (not a browser error page)
    const title = await page.title();
    expect(title).not.toBe('');

    // The page should not show a browser-level network error
    const body = await page.locator('body').textContent();
    expect(body).not.toContain('ERR_INTERNET_DISCONNECTED');
    expect(body).not.toContain('No internet');

    // Go back online
    await page.context().setOffline(false);
  });
});
