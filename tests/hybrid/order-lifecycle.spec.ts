import { test, expect } from '../../src/fixtures/test';

test.describe('Hybrid Order Lifecycle (API seed -> UI verify -> API cleanup)', () => {
  test('renders an API-seeded order in the UI and allows cancelling it', async ({
    seededOrder,
    ordersPage,
    api,
  }) => {
    await ordersPage.goto();

    const row = ordersPage.rowFor(seededOrder.id);
    await expect(row).toBeVisible();
    await expect(row).toContainText(seededOrder.productName);
    await expect(row).toContainText(`INR ${seededOrder.totalInr}`);

    // cancel from UI, then confirm the backend actually removed it
    await ordersPage.cancelOrder(seededOrder.id);
    await expect(row).toHaveCount(0);

    const after = await api.listOrders();
    const stillExists = after.items.some((item) => item.id === seededOrder.id);
    expect(stillExists, 'Cancelled order should not remain in API response').toBe(false);
  });

  test('placing an order from the storefront creates a valid backend record', async ({
    storePage,
    api,
  }) => {
    await storePage.goto();
    await expect(storePage.userBadge).toContainText('Signed in as');

    await storePage.orderProduct('prod_hd_03');
    await expect(storePage.statusBanner).toBeVisible();

    const bannerText = (await storePage.statusBanner.textContent()) || '';
    const match = bannerText.match(/ord_[a-f0-9]+/);
    expect(match, 'Banner should show the newly generated order id').not.toBeNull();

    const createdId = match![0];
    try {
      const orders = await api.listOrders();
      const found = orders.items.find((o) => o.id === createdId);
      expect(found).toBeDefined();
      expect(found?.productId).toBe('prod_hd_03');
      expect(found?.totalInr).toBe(6999);
    } finally {
      // clean up even if an assertion above fails
      await api.deleteOrder(createdId);
    }
  });
});
