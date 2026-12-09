import { test as setup, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { AUTH_FILE } from '../../playwright.config';

setup('authenticate once via API and save storageState', async ({ request }) => {
  const email = process.env.TEST_USER_EMAIL || 'ritesh@shopdemo.local';
  const password = process.env.TEST_USER_PASSWORD || 'Pass@1234';

  // hitting the login API directly saves a few seconds per spec compared to typing into the UI form
  const res = await request.post('/api/auth/login', {
    data: { email, password },
  });
  expect(res.status(), 'Setup login should succeed').toBe(200);

  fs.mkdirSync(path.dirname(AUTH_FILE), { recursive: true });
  await request.storageState({ path: AUTH_FILE });
});
