import { Locator, Page } from '@playwright/test';

export class StorePage {
  readonly userBadge: Locator;
  readonly searchInput: Locator;
  readonly searchBtn: Locator;
  readonly loadingBanner: Locator;
  readonly errorBanner: Locator;
  readonly statusBanner: Locator;
  readonly productCards: Locator;

  constructor(private readonly page: Page) {
    this.userBadge = page.getByTestId('user-badge');
    this.searchInput = page.getByTestId('search-input');
    this.searchBtn = page.getByTestId('search-btn');
    this.loadingBanner = page.getByTestId('loading-banner');
    this.errorBanner = page.getByTestId('error-banner');
    this.statusBanner = page.getByTestId('status-banner');
    this.productCards = page.locator('[data-testid^="product-card-"]');
  }

  async goto() {
    await this.page.goto('/');
  }

  async search(term: string) {
    await this.searchInput.fill(term);
    await this.searchBtn.click();
  }

  cardFor(productId: string) {
    return this.page.getByTestId(`product-card-${productId}`);
  }

  async orderProduct(productId: string) {
    await this.page.getByTestId(`buy-${productId}`).click();
  }
}
