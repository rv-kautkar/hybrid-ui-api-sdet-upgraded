import { APIRequestContext, expect } from '@playwright/test';
import { Order, OrderListSchema, OrderSchema, ProductListSchema } from './schemas';

export class ShopApiClient {
  constructor(private readonly request: APIRequestContext) {}

  async login(email: string, password: string) {
    const res = await this.request.post('/api/auth/login', {
      data: { email, password },
    });
    expect(res.status(), 'API login should succeed').toBe(200);
    return res.json();
  }

  async getProducts(query?: string) {
    const url = query ? `/api/products?q=${encodeURIComponent(query)}` : '/api/products';
    const res = await this.request.get(url);
    expect(res.status()).toBe(200);
    return ProductListSchema.parse(await res.json());
  }

  async listOrders() {
    const res = await this.request.get('/api/orders');
    expect(res.status()).toBe(200);
    return OrderListSchema.parse(await res.json());
  }

  async createOrder(productId: string, quantity = 1): Promise<Order> {
    const res = await this.request.post('/api/orders', {
      data: { productId, quantity },
    });
    expect(res.status(), 'Order creation should return 201').toBe(201);
    return OrderSchema.parse(await res.json());
  }

  async deleteOrder(orderId: string) {
    const res = await this.request.delete(`/api/orders/${orderId}`);
    // 404 is fine during cleanup if the UI test already cancelled it
    expect([204, 404]).toContain(res.status());
  }
}
