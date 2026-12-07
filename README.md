<div align="center">

# QuantLedger

### Architectural Equity Analytics, Paper Trading & In-Browser ML Forecasting

[![React](https://img.shields.io/badge/React-18.3-181615?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0-181615?style=for-the-badge&logo=vite&logoColor=FFD62E)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-181615?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)](https://tailwindcss.com/)
[![Zustand](https://img.shields.io/badge/State-Zustand_5-181615?style=for-the-badge)](https://zustand-demo.pmnd.rs/)
[![Vitest](https://img.shields.io/badge/Tests-10_Passing-0F9D58?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)

[Overview](#-overview) · [Pages & Features](#-pages--features) · [ML & Market Math](#-quantitative--ml-engines) · [Current Architecture](#-current-architecture-frontend-only) · [Planned Backend](#-planned-backend-architecture) · [Setup](#-getting-started)

</div>

---

> **Educational Prototype & Simulation Notice**
>
> All market prices, live ticks, order fills, and Ridge Regression ML forecasts in the current version are **generated locally in-browser** across 12 major Indian NSE blue-chip tickers (`RELIANCE`, `TCS`, `HDFCBANK`, `INFY`, `ICICIBANK`, `TATAMOTORS`, `BHARTIARTL`, `ITC`, `SUNPHARMA`, `LT`, `BAJFINANCE`, `MARUTI`). There is **no live exchange feed, no real money, and no financial advice**.

---

## 📌 Overview

**QuantLedger** combines a **light architectural editorial UI** with a **deterministic market simulator**, a **₹10,00,000 virtual-cash paper trading desk**, and a **real in-browser Ridge Regression forecasting engine**.

It is engineered so users and evaluators can explore quantitative finance, portfolio risk diagnostics, and interpretable machine learning **offline and instantaneously**, while keeping a clean modular boundary ready for a full-stack Python/FastAPI + TimescaleDB backend.

---

## ✨ Pages & Features

| View | Key Capabilities |
| :--- | :--- |
| **Home** | Architectural landing showcase with notched hero banner, 4 pastel pillar cards, interactive `"Journey of a Paper Trade"` accordion, and live blue-chip spotlight switcher. |
| **Dashboard** | Live scrolling ticker tape, animated count-up stat cards (`en-IN` ₹ formatting), portfolio area chart (`1D`–`1Y`), Stock/Sector allocation donut, top movers with SVG sparklines, and cap-weighted **FOLIO 50** index. |
| **Portfolio** | Sortable holdings ledger (`Ticker`, `Qty`, `Avg Buy`, `Price`, `Day Change`, `P&L`, `Weight %`), 400ms tick flash highlights, and a slide-over position drawer with transaction history. |
| **Watchlist** | Autocomplete ticker search, starred favorites filter, quick trade/remove controls, and drag-to-reorder cards powered by Framer Motion `Reorder`. |
| **Markets** | Market-cap-sized Treemap heatmap, Gainers/Losers leaderboards, and 1-day sector performance bar chart. |
| **Trade (Paper)** | ₹10,00,000 virtual cash Buy/Sell execution desk with real-time cash/holding validation, live **ML Signal** preview, toast confirmations, and order history log. |
| **Insights** | **In-Browser ML 14-Day Forecast** (`ComposedChart` + 1σ band + feature attribution), Risk Meter gauge, Diversification score, `-20%` to `+20%` beta-weighted What-If simulator, and *"₹10,000 invested 1 year ago"* comparison chart. |

---

## 🧮 Quantitative & ML Engines

Click below to inspect the mathematical models running locally in JavaScript today:

<details>
<summary><strong>📐 Simulated Market Engine (<code>src/engine/market.js</code>)</strong></summary>

1. **Deterministic Seeded PRNG**: Uses a Mulberry32 generator (`seed = 20261207`) + Box-Muller Gaussian sampling so 1-year historical series remain identical across reloads.
2. **Geometric Brownian Motion (GBM)**: Simulates 252 trading days per stock using per-company drift ($\mu$) and volatility ($\sigma$):
   $$S_t = S_{t-1} \cdot \exp\left(\left(\mu - \frac{1}{2}\sigma^2\right)\Delta t + \sigma\sqrt{\Delta t}\,Z\right), \quad \Delta t = \frac{1}{252}$$
3. **Live Ticker & Market Hours**: Applies random-walk ticks every `1.5s` (scalable to `1x`, `2x`, `5x`), updates the cap-weighted **FOLIO 50** index, toggles Market Open/Closed on a simulated IST clock, and fires periodic news catalyst shocks.

</details>

<details>
<summary><strong>🧠 In-Browser Ridge Regression ML Predictor (<code>src/engine/mlPredictor.js</code>)</strong></summary>

1. **Engineered Technical Features** (5 indicators + unpenalized bias):
   - `5D Mean Reversion`: $(P_t - \text{SMA}_5) / \text{SMA}_5$
   - `20D Trend Deviation`: $(P_t - \text{SMA}_{20}) / \text{SMA}_{20}$
   - `5D Momentum`: $(P_t - P_{t-5}) / P_{t-5}$
   - `RSI-14 Oscillator`: $(\text{RSI}_{14} - 50) / 50 \in [-1, 1]$
   - `10D Realized Volatility`: rolling standard deviation of daily returns
2. **Closed-Form L2 Optimization**: Solves $(X^T X + \lambda I)w = X^T y$ via Gaussian elimination with partial pivoting in `< 1 ms` in the browser to predict forward 5-day return.
3. **Honest Walk-Forward Validation**: Splits history chronologically (**80% train / 20% out-of-sample test**) to compute real **Directional Hit Rate (%)** and **RMSE (%)** before projecting a 14-day forecast cone ($\pm 1\sigma_{\text{res}}\sqrt{t/5}$).

</details>

<details>
<summary><strong>📊 Pure Portfolio Analytics & Formatting (<code>src/utils/finance.js</code>, <code>src/utils/format.js</code>)</strong></summary>

- **Indian Locale Formatting**: `formatINR`, `formatCompact` (`K`, `L` Lakh, `Cr` Crore), and `formatPercent` using `en-IN` grouping.
- **Risk & Diversification**: Weighted annualized volatility adjusted for partial correlation, Herfindahl-Hirschman Index (HHI) concentration score, and beta-weighted What-If market shock projections.

</details>

---

## 🏗 Current Architecture (Frontend-Only)

All market generation, ML inference, and state updates execute locally inside the client bundle:

```mermaid
flowchart LR
    D["src/data/stocks.js<br/>(12 NSE Tickers & Initial Portfolio)"] --> M["src/engine/market.js<br/>(Seeded GBM & Live Ticks)"]
    M --> S["src/store/useMarketStore.js<br/>(Zustand Reactive Store)"]
    D --> ML["src/engine/mlPredictor.js<br/>(Ridge Regression + 80/20 Val)"]
    M --> ML
    S --> F["src/utils/finance.js<br/>(P&L, Risk, What-If Math)"]
    S --> UI["src/pages/* & src/components/*<br/>(React + Recharts + Framer Motion)"]
    ML --> UI
    F --> UI
```

---

## 🚀 Planned Backend Architecture

When scaling QuantLedger from an offline-capable client prototype into a live full-stack platform, the frontend store and engine modules map cleanly onto a **FastAPI + TimescaleDB + Redis** backend:

```mermaid
flowchart TB
    Client["React + Vite Client<br/>(Zustand + Recharts UI)"]
    Gateway["API Gateway / FastAPI<br/>(REST + WebSocket Server)"]
    Auth["Auth & Session<br/>(JWT / OAuth2)"]
    Feed["Market Data Adapter<br/>(NSE / Exchange Feed or Simulator)"]
    Redis["Redis Pub/Sub & Cache<br/>(Sub-second Tick Fan-out)"]
    PG["PostgreSQL + TimescaleDB<br/>(OHLCV Hypertables, Orders, Holdings)"]
    MLWorker["Python ML Worker<br/>(scikit-learn / XGBoost / Retraining)"]

    Client <-->|"HTTPS REST"| Gateway
    Client <-->|"WSS Live Ticks"| Gateway
    Gateway --> Auth
    Gateway <--> PG
    Gateway <--> Redis
    Feed --> Redis
    Feed --> PG
    PG --> MLWorker
    MLWorker -->|"Model Artifacts & Signals"| PG
```

<details>
<summary><strong>🔌 Planned REST & WebSocket Contract (Preview)</strong></summary>

| Protocol | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/v1/stocks` | Fetch tracked equities, metadata, and latest OHLCV snapshot |
| `GET` | `/api/v1/stocks/{ticker}/history?range=1Y` | Query TimescaleDB continuous aggregates (`1D`, `1W`, `1M`, `6M`, `1Y`) |
| `WS` | `/ws/v1/ticks` | Stream live price ticks, index updates, and market catalyst alerts from Redis |
| `GET` | `/api/v1/portfolio` | Retrieve authenticated user holdings, virtual cash balance, and ledger |
| `POST` | `/api/v1/orders` | Validate and execute persistent paper `BUY` / `SELL` orders |
| `GET` | `/api/v1/ml/forecast/{ticker}` | Serve cached 14-day ML predictions, confidence bands, and SHAP/feature weights |

</details>

---

## 📁 Project Structure

```text
├── index.html
├── package.json
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── index.css
    ├── data/
    │   └── stocks.js                 # 12 NSE blue-chip configs, initial ₹10L cash & holdings
    ├── engine/
    │   ├── market.js                 # Mulberry32 PRNG, GBM history, FOLIO 50 index, news events
    │   ├── market.test.js            # Market engine Vitest suite (3 tests)
    │   ├── mlPredictor.js            # Ridge Regression trainer, 80/20 walk-forward validation
    │   └── mlPredictor.test.js       # ML solver & forecast Vitest suite (2 tests)
    ├── store/
    │   └── useMarketStore.js         # Zustand global state (prices, trades, watchlist, clock)
    ├── utils/
    │   ├── format.js                 # en-IN currency, compact (L/Cr), and percent formatters
    │   ├── finance.js                # Pure P&L, HHI diversification, risk, and beta what-if math
    │   └── finance.test.js           # Financial math Vitest suite (5 tests)
    ├── components/
    │   ├── ChangeBadge.jsx           # Accessible gain/loss badge with directional arrows
    │   ├── GeometricGlyph.jsx        # Architectural dot-matrix SVG icons
    │   ├── Header.jsx                # Top editorial nav, playback controls, SIMULATED DATA badge
    │   ├── HoldingDrawer.jsx         # Slide-over stock chart & transaction history drawer
    │   ├── Layout.jsx                # Responsive shell & educational disclaimer footer
    │   ├── PriceDisplay.jsx          # Tabular price readout with 400ms tick flash
    │   ├── RiskGauge.jsx             # Semicircular SVG volatility/concentration gauge
    │   ├── Sidebar.jsx               # Mobile bottom navigation tab bar
    │   ├── Sparkline.jsx             # Lightweight memoized SVG trend sparklines
    │   ├── StatCard.jsx              # Pastel count-up KPI cards
    │   ├── TickerTape.jsx            # Continuous marquee ticker strip
    │   └── ToastContainer.jsx        # Animated trade & simulated news toast stack
    └── pages/
        ├── Home.jsx                  # Editorial main landing page & stock spotlight
        ├── Dashboard.jsx             # Portfolio KPIs, area chart, allocation donut, FOLIO 50
        ├── Portfolio.jsx             # Sortable holdings table + drawer trigger
        ├── Watchlist.jsx             # Autocomplete search, star filter & drag-to-reorder cards
        ├── Markets.jsx               # Market-cap Treemap heatmap, gainers/losers & sector bars
        ├── Trade.jsx                 # Virtual ₹10,00,000 paper order desk + ML signal chip
        └── Insights.jsx              # ML 14D forecast, risk meter, what-if slider, 1Y bar chart
```

---

## 🛠 Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Run all unit tests (10 tests across 3 suites)
npm test

# 3. Start local development server
npm run dev

# 4. Build optimized production bundle
npm run build
```

---

## 🗺 Roadmap

- [x] Seeded Geometric Brownian Motion market engine (`1D`–`1Y` + `1.5s` live ticks)
- [x] Light architectural UI with editorial `Home` landing page & 6 workspace views
- [x] In-browser L2 Ridge Regression ML predictor with 80/20 walk-forward validation
- [x] Virtual ₹10,00,000 paper trading desk & beta-weighted What-If stress testing
- [x] Unit-tested math & ML engines (`10/10` Vitest tests passing)
- [ ] **Phase 2 (Backend)**: FastAPI + PostgreSQL/TimescaleDB persistence for user portfolios & orders
- [ ] **Phase 3 (Streaming)**: Redis-backed WebSocket tick server & live NSE market-data adapter
- [ ] **Phase 4 (ML Pipeline)**: Offline Python model training (XGBoost / LSTM) with scheduled backtesting
