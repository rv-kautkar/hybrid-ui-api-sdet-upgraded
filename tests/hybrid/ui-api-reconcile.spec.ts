import { test, expect } from '../../src/fixtures/test';
import { ProductListSchema } from '../../src/api/schemas';

test.describe('UI-to-API Data Reconciliation + Zod Contract Check', () => {
  test('rendered catalog cards match the validated backend API payload', async ({
    page,
    storePage,
  }) => {
    // start listening before navigation so we don't miss the initial catalog fetch
    const productsResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/products') && res.request().method() === 'GET'
    );

    await storePage.goto();
    const response = await productsResponsePromise;
    expect(response.status()).toBe(200);

    // strict runtime schema validation catches silent backend contract drift
    const parsed = ProductListSchema.parse(await response.json());
    expect(parsed.items.length).toBeGreaterThan(0);

    await expect(storePage.productCards).toHaveCount(parsed.items.length);

    for (const product of parsed.items) {
      const card = storePage.cardFor(product.id);
      await expect(card.getByTestId('product-name')).toHaveText(product.name);
      await expect(card.getByTestId('product-category')).toHaveText(product.category);
      await expect(card.getByTestId('product-price')).toHaveText(`INR ${product.priceInr}`);
    }
  });

  test('search query filters both API payload and visible DOM consistently', async ({
    page,
    storePage,
  }) => {
    await storePage.goto();

    const searchResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/products?q=Mouse') && res.status() === 200
    );

    await storePage.search('Mouse');
    const searchRes = await searchResponsePromise;
    const parsed = ProductListSchema.parse(await searchRes.json());

    expect(parsed.total).toBe(1);
    await expect(storePage.productCards).toHaveCount(1);
    await expect(storePage.productCards.first()).toContainText(parsed.items[0].name);
  });
});
