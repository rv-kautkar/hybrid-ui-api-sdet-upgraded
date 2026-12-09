import { test as base, expect } from '@playwright/test';
import { ShopApiClient } from '../api/client';
import { Order } from '../api/schemas';
import { LoginPage } from '../pages/LoginPage';
import { OrdersPage } from '../pages/OrdersPage';
import { StorePage } from '../pages/StorePage';

type AppFixtures = {
  api: ShopApiClient;
  storePage: StorePage;
  ordersPage: OrdersPage;
  loginPage: LoginPage;
  // seeds a fresh order via API before the test and guarantees cleanup afterwards
  seededOrder: Order;
};

export const test = base.extend<AppFixtures>({
  api: async ({ request }, use) => {
    await use(new ShopApiClient(request));
  },

  storePage: async ({ page }, use) => {
    await use(new StorePage(page));
  },

  ordersPage: async ({ page }, use) => {
    await use(new OrdersPage(page));
  },

  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },

  seededOrder: async ({ api }, use) => {
    const order = await api.createOrder('prod_kb_01', 2);
    await use(order);
    // always clean up so tests never leave stray data behind
    await api.deleteOrder(order.id);
  },
});

export { expect };
