import { Locator, Page } from '@playwright/test';

export class OrdersPage {
  readonly rows: Locator;
  readonly errorBanner: Locator;

  constructor(private readonly page: Page) {
    this.rows = page.locator('[data-testid^="order-row-"]');
    this.errorBanner = page.getByTestId('orders-error');
  }

  async goto() {
    await this.page.goto('/orders');
  }

  rowFor(orderId: string) {
    return this.page.getByTestId(`order-row-${orderId}`);
  }

  async cancelOrder(orderId: string) {
    await this.page.getByTestId(`cancel-${orderId}`).click();
  }
}
