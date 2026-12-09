import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../../src/fixtures/test';

test.describe('Automated WCAG Accessibility Audits (@a11y)', () => {
  test('catalog page has no serious or critical WCAG A/AA violations', async ({
    page,
    storePage,
  }) => {
    await storePage.goto();
    await expect(storePage.productCards.first()).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });

  test('orders page has no WCAG A/AA violations', async ({ page, ordersPage }) => {
    await ordersPage.goto();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
  });
});
