# Payment Orchestration Dashboard

Admin console for a payment orchestration platform, built with Vue 3 and TypeScript. It uses the [payment-orchestration-api](https://github.com/Murad13Dev/payment-orchestration-api) backend.

> **Status:** personal project. Configuration screens use real API data. Transaction analytics are simulated and marked **DEMO** in the UI, because the platform does not process payments yet.

![Connector routing, commissions and filters](docs/screenshots/connector-detail.png)

| Dashboard | Shop setup |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Shop detail](docs/screenshots/shop-detail.png) |
| **Checkout preview** | **Roles and permissions** |
| ![Checkout preview](docs/screenshots/checkout-preview.png) | ![Admin users](docs/screenshots/admin-users.png) |

All names and data in the screenshots are fictional.

## Features

- Customizable dashboard: movable widgets, templates and a saved layout
- Management screens for merchants, providers, PSP terminals, shops and connectors
- Setup health score for each shop
- Hosted checkout preview based on the shop's settings
- API keys, audit logs and admin users
- Login with 2FA, and navigation based on the user's permissions

## Tech stack

Vue 3, TypeScript, Vite, Pinia, Vue Router, PrimeVue, Tailwind CSS, Chart.js, grid-layout-plus.

## Run locally

Requires Node.js and the API running on `http://localhost:8080`.

```bash
npm ci
npm run dev      # http://localhost:3000, proxies /api to the backend
npm run build    # type-check and production build
```
