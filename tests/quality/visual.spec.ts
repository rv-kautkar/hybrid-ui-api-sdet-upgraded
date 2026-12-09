import { test, expect } from '../../src/fixtures/test';

test.describe('Visual Regression Gates (@visual)', () => {
  // skipped by default in CI until baseline snapshots are committed for Linux runners
  test.skip(!!process.env.CI && !process.env.RUN_VISUAL, 'Run with RUN_VISUAL=1 after committing Linux baselines');

  test('catalog header and search layout remain visually consistent', async ({
    page,
    storePage,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await storePage.goto();
    await expect(storePage.productCards.first()).toBeVisible();

    await expect(page).toHaveScreenshot('catalog-desktop.png', {
      fullPage: true,
      // mask dynamic session text if running under different test accounts
      mask: [storePage.userBadge],
    });
  });
});
