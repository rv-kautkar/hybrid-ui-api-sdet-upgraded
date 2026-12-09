import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4173';
export const AUTH_FILE = path.join(__dirname, '.auth', 'user.json');

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,

  expect: {
    timeout: 5_000,
    toHaveScreenshot: {
      // small tolerance so minor font rendering differences between OSes don't cause noise
      maxDiffPixelRatio: 0.02,
    },
  },

  reporter: process.env.CI
    ? [
        ['blob'],
        ['allure-playwright', { outputFolder: 'allure-results' }],
        ['list'],
      ]
    : [
        ['list'],
        ['html', { open: 'never' }],
        ['allure-playwright', { outputFolder: 'allure-results' }],
      ],

  use: {
    baseURL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  // spin up the local demo app automatically so tests don't depend on flaky public sites
  webServer: {
    command: 'node app/server.mjs',
    url: `${baseURL}/health`,
    reuseExistingServer: !process.env.CI,
    timeout: 20_000,
  },

  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },
    {
      name: 'chromium',
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: AUTH_FILE,
      },
      testIgnore: /.*\.setup\.ts/,
    },
  ],
});
