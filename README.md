# Hybrid UI + API SDET Framework

A practical Playwright + TypeScript test automation suite that pairs API-level speed with browser-level verification. Instead of relying on flaky third-party demo sites, the repo bundles a small self-hosted storefront + REST API (`app/server.mjs`) so every test runs reliably both locally and in CI.

## What's Inside

- **API-First Auth (`storageState`):** `tests/setup/auth.setup.ts` logs in once via `POST /api/auth/login` and saves the authenticated cookie state to `.auth/user.json`. UI tests reuse that state directly instead of repeating login form flows.
- **API Data Seeding & Cleanup:** Custom Playwright fixtures (`src/fixtures/test.ts`) create fresh orders over the API before a test starts and clean them up in teardown so runs never step on each other.
- **UI-to-API Data Reconciliation + Zod Contracts:** `tests/hybrid/ui-api-reconcile.spec.ts` captures live `/api/products` responses, validates the JSON against strict Zod schemas (`src/api/schemas.ts`), and verifies the rendered DOM cards match the payload.
- **Network Chaos & Fault Injection:** `tests/resilience/network-chaos.spec.ts` uses `page.route()` to simulate `500` server errors, `429` rate-limits, and slow network latency to confirm the UI degrades gracefully.
- **Accessibility & Visual Gates:** Automated WCAG 2.0 A/AA audits using `@axe-core/playwright` plus optional visual snapshot checks (`toHaveScreenshot`).
- **CI Sharding & Live Allure Reports:** `.github/workflows/ci.yml` splits tests across parallel shards (`--shard=1/2`, `2/2`), merges Allure results, and publishes the report to GitHub Pages.

## Project Structure

```text
hybrid-ui-api-sdet/
├── app/                     # Self-hosted storefront UI + REST API (zero external deps)
├── src/
│   ├── api/                 # APIRequestContext client + Zod schemas
│   ├── fixtures/            # Custom Playwright fixtures (api, pages, seededOrder)
│   └── pages/               # Page Object Models (Login, Store, Orders)
├── tests/
│   ├── setup/               # API-based storageState auth setup
│   ├── hybrid/              # Seed->Verify->Cleanup & UI/API reconciliation specs
│   ├── resilience/          # page.route() 500 / 429 / latency tests
│   └── quality/             # axe-core WCAG audits & visual snapshot gate
├── .github/workflows/ci.yml # Sharded CI + Allure GitHub Pages deployment
└── Dockerfile               # Containerized execution
```

## Quick Start

```bash
npm install
npx playwright install chromium
npm test
```

Run targeted suites:

```bash
npm run test:hybrid
npm run test:chaos
npm run test:a11y
npm run typecheck
```

Generate local Allure report:

```bash
npm run report:allure
```

Generate / update visual baselines locally:

```bash
npm run test:visual:update
```

Run inside Docker:

```bash
docker build -t hybrid-ui-api-sdet .
docker run --rm hybrid-ui-api-sdet
```

## Enabling GitHub Pages for Allure Reports

1. Push this repo to GitHub on the `main` branch.
2. Go to **Settings -> Pages -> Build and deployment -> Source** and pick **GitHub Actions**.
3. Once the CI workflow finishes, your live Allure dashboard will be published automatically.
