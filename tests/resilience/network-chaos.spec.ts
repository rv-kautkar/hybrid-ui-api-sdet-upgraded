import { test, expect } from '../../src/fixtures/test';

test.describe('Network Interception & Chaos Resilience (@chaos)', () => {
  test('shows fallback error banner on 500 Internal Server Error', async ({
    page,
    storePage,
  }) => {
    await page.route('**/api/products*', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Upstream database unavailable' }),
      });
    });

    await storePage.goto();

    await expect(storePage.errorBanner).toBeVisible();
    await expect(storePage.errorBanner).toContainText('temporarily unavailable');
    await expect(storePage.productCards).toHaveCount(0);
  });

  test('handles 429 rate-limit response cleanly without crashing UI', async ({
    page,
    storePage,
  }) => {
    await page.route('**/api/products*', async (route) => {
      await route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Rate limit exceeded' }),
      });
    });

    await storePage.goto();

    await expect(storePage.errorBanner).toBeVisible();
    await expect(storePage.errorBanner).toContainText('Too many requests');
  });

  test('displays loading state during slow network latency and recovers', async ({
    page,
    storePage,
  }) => {
    await page.route('**/api/products*', async (route) => {
      // artificial delay to make sure the loading indicator actually shows up
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.continue();
    });

    const navPromise = storePage.goto();
    await expect(storePage.loadingBanner).toBeVisible();
    await navPromise;

    await expect(storePage.loadingBanner).toBeHidden();
    await expect(storePage.productCards.first()).toBeVisible();
  });
});
