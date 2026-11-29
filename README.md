# Saans

[![CI](https://github.com/DamT0wn/Saans-/actions/workflows/ci.yml/badge.svg)](https://github.com/DamT0wn/Saans-/actions/workflows/ci.yml)

Saans helps Indian households understand urban air pollution and compare routine changes. It brings a particulate AQI estimate, a two-day forecast, a guided daily plan, a browser-side simulator, and a cited chat into one app. The engine computes impact estimates before the model selects or explains actions.

![Saans Today dashboard in demo mode](docs/screenshots/today.webp)

[Open the live Saans app](https://saans-air-quality-psi.vercel.app). The submission video is pending. The local demo runs without credentials.

## Run locally

Use Node.js 24. For the keyless demo, copy `.env.example` to `.env.local` with `DEMO_MODE=true`. Set it to `false` for live Open-Meteo forecasts.

```sh
npm ci
npm run dev
```

Open [Saans on localhost](http://localhost:3000). Try **Household → Plan → Mark done → Impact**, or open **Ask** for sourced guidance. Four fixture cities are available in demo mode. The optional live model settings are documented in [AI usage](AI_USAGE.md).

## Verification

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm run test:a11y
```

The engine suite checks the AQI breakpoints, forecast fallback and hand-calculated exposure. The contract suite includes twenty plan scenarios, provider repair and fallback, numeric provenance, prompt injection and medical redirection. Browser tests cover the keyless journey, chat history, Hindi, offline status and axe at 360 px. The workflow additionally runs npm audit, Gitleaks and the 10 MB tracked-source budget.

## Data and design limits

- Forecasts are modelled by Open-Meteo and Copernicus CAMS. The Indian AQI estimate uses only PM2.5 and PM10 with rolling averages and a documented Severe extrapolation. NCR GRAP tiers are indicative. Published CAQM orders determine actual restrictions.
- The engine models a single member and trip, with illustrative midpoints and source notes on Methodology. The ledger retains one modelled scenario per day to avoid double-counting. Guidance is informational.
- Household settings, the ledger and chat history stay in the browser. Air and plan requests use geographic and reduced enum or boolean settings. Ask sends your current question to the Saans route. The model receives only approved reference blocks.
- Today, Plan and Ask offer Hindi. The simulator, methodology and household setup currently use English. Offline support retains the current tab’s forecast. The app uses a bounded keyword catalog, with browser-local storage and process-local caching and quotas.
- Hosted model performance and live model evaluation depend on configured services and have separate checks.

[Open-Meteo air quality](https://open-meteo.com/en/docs/air-quality-api) · [CPCB AQI reference](https://www.cpcb.nic.in/displaypdf.php?id=bmF0aW9uYWwtYWlyLXF1YWxpdHktaW5kZXgvQWJvdXRfQVFJLnBkZg) · [CAQM orders](https://caqm.nic.in/)

[Architecture and data flow](ARCHITECTURE.md) · [Requirements and verification](docs/srs-frs.md) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)
