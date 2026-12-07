/**
 * Local simulated market engine for FolioLive.
 * Produces deterministic 1Y histories via Geometric Brownian Motion (GBM)
 * and drives live random-walk ticks + simulated news catalysts.
 */

export function createRng(seed = 20261207) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function gaussian(rng) {
  let u1 = rng();
  let u2 = rng();
  while (u1 <= 1e-7) u1 = rng();
  return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
}

function getTradingDates(count, endDateStr = '2026-12-07') {
  const dates = [];
  const cursor = new Date(`${endDateStr}T00:00:00Z`);
  while (dates.length < count) {
    const day = cursor.getUTCDay();
    if (day !== 0 && day !== 6) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return dates.reverse();
}

function formatShortDate(isoDate) {
  const [, m, d] = isoDate.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(d)} ${months[Number(m) - 1]}`;
}

export function generateMarketDataset(stocks, seed = 20261207) {
  const rng = createRng(seed);
  const tradingDays = 252;
  const dates = getTradingDates(tradingDays);
  const dt = 1 / tradingDays;

  const dailyHistory = {};
  const intradayHistory = {};
  const initialPrices = {};
  const prevCloses = {};

  for (const stock of stocks) {
    // Raw GBM path
    const raw = [100];
    for (let i = 1; i < tradingDays; i += 1) {
      const z = gaussian(rng);
      const drift = (stock.mu - 0.5 * stock.sigma * stock.sigma) * dt;
      const shock = stock.sigma * Math.sqrt(dt) * z;
      raw.push(raw[i - 1] * Math.exp(drift + shock));
    }

    // Anchor final day close near stock.basePrice
    const scale = stock.basePrice / raw[raw.length - 1];
    const series = raw.map((val, idx) => ({
      date: dates[idx],
      label: formatShortDate(dates[idx]),
      price: Number((val * scale).toFixed(2)),
    }));

    dailyHistory[stock.ticker] = series;
    const prevClose = series[series.length - 2]?.price ?? series[series.length - 1].price;
    const lastPrice = series[series.length - 1].price;
    prevCloses[stock.ticker] = prevClose;
    initialPrices[stock.ticker] = lastPrice;

    // Intraday 1D bridge (09:15 to 15:30 IST, 26 steps of 15 min)
    const intraday = [];
    const steps = 26;
    let cur = prevClose;
    const totalMove = lastPrice - prevClose;
    for (let i = 0; i < steps; i += 1) {
      const totalMinutes = 9 * 60 + 15 + i * 15;
      const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
      const mm = String(totalMinutes % 60).padStart(2, '0');
      if (i === 0) {
        cur = prevClose;
      } else if (i === steps - 1) {
        cur = lastPrice;
      } else {
        const progress = i / (steps - 1);
        const target = prevClose + totalMove * progress;
        const noise = gaussian(rng) * prevClose * (stock.sigma / 42);
        cur = Math.max(10, target + noise * (1 - progress * 0.6));
      }
      intraday.push({
        label: `${hh}:${mm}`,
        price: Number(cur.toFixed(2)),
      });
    }
    intradayHistory[stock.ticker] = intraday;
  }

  // Base market cap denominator so FOLIO 50 starts at 20,000 a year ago
  const initialTotalCap = stocks.reduce(
    (sum, s) => sum + dailyHistory[s.ticker][0].price * s.sharesCr,
    0,
  );
  const indexMultiplier = initialTotalCap > 0 ? 20000 / initialTotalCap : 1;

  return {
    dates,
    dailyHistory,
    intradayHistory,
    initialPrices,
    prevCloses,
    indexMultiplier,
  };
}

export function computeFolioIndexValue(stocks, prices, indexMultiplier) {
  const totalCap = stocks.reduce((sum, s) => {
    const p = prices[s.ticker] ?? s.basePrice;
    return sum + p * s.sharesCr;
  }, 0);
  return Number((totalCap * indexMultiplier).toFixed(2));
}

export function getStockRangeSeries(dailySeries, intradaySeries, range, livePrice) {
  if (!dailySeries || dailySeries.length === 0) return [];

  if (range === '1D') {
    const base = intradaySeries ? [...intradaySeries] : [];
    if (base.length > 0 && Number.isFinite(livePrice)) {
      base[base.length - 1] = { ...base[base.length - 1], price: livePrice };
    }
    return base;
  }

  const sliceCounts = {
    '1W': 6,
    '1M': 22,
    '6M': 126,
    '1Y': dailySeries.length,
  };
  const count = sliceCounts[range] ?? dailySeries.length;
  const sliced = dailySeries.slice(-count).map((pt) => ({ ...pt }));
  if (sliced.length > 0 && Number.isFinite(livePrice)) {
    sliced[sliced.length - 1].price = livePrice;
  }
  return sliced;
}

export function getPortfolioRangeSeries(holdings, dailyHistory, intradayHistory, prices, cash, range) {
  if (!holdings || holdings.length === 0) {
    return [{ label: 'Now', value: cash, holdingsValue: 0 }];
  }

  if (range === '1D') {
    const firstTicker = holdings[0].ticker;
    const len = intradayHistory[firstTicker]?.length ?? 0;
    const points = [];
    for (let i = 0; i < len; i += 1) {
      let holdingsVal = 0;
      for (const h of holdings) {
        const series = intradayHistory[h.ticker];
        const p = i === len - 1 ? (prices[h.ticker] ?? h.avgBuyPrice) : (series?.[i]?.price ?? h.avgBuyPrice);
        holdingsVal += h.quantity * p;
      }
      points.push({
        label: intradayHistory[firstTicker][i].label,
        value: Number((holdingsVal + cash).toFixed(2)),
        holdingsValue: Number(holdingsVal.toFixed(2)),
      });
    }
    return points;
  }

  const sliceCounts = {
    '1W': 6,
    '1M': 22,
    '6M': 126,
    '1Y': 252,
  };
  const count = sliceCounts[range] ?? 252;
  const refSeries = dailyHistory[holdings[0].ticker] ?? [];
  const startIdx = Math.max(0, refSeries.length - count);
  const points = [];

  for (let i = startIdx; i < refSeries.length; i += 1) {
    const isLast = i === refSeries.length - 1;
    let holdingsVal = 0;
    for (const h of holdings) {
      const series = dailyHistory[h.ticker];
      const p = isLast ? (prices[h.ticker] ?? h.avgBuyPrice) : (series?.[i]?.price ?? h.avgBuyPrice);
      holdingsVal += h.quantity * p;
    }
    points.push({
      label: refSeries[i].label,
      date: refSeries[i].date,
      value: Number((holdingsVal + cash).toFixed(2)),
      holdingsValue: Number(holdingsVal.toFixed(2)),
    });
  }
  return points;
}

export function getFolioIndexSeries(stocks, dailyHistory, intradayHistory, prices, indexMultiplier, range) {
  if (range === '1D') {
    const ref = intradayHistory[stocks[0].ticker] ?? [];
    return ref.map((pt, idx) => {
      const isLast = idx === ref.length - 1;
      const cap = stocks.reduce((sum, s) => {
        const p = isLast ? (prices[s.ticker] ?? s.basePrice) : (intradayHistory[s.ticker]?.[idx]?.price ?? s.basePrice);
        return sum + p * s.sharesCr;
      }, 0);
      return {
        label: pt.label,
        value: Number((cap * indexMultiplier).toFixed(2)),
      };
    });
  }

  const sliceCounts = { '1W': 6, '1M': 22, '6M': 126, '1Y': 252 };
  const count = sliceCounts[range] ?? 252;
  const ref = dailyHistory[stocks[0].ticker] ?? [];
  const startIdx = Math.max(0, ref.length - count);
  const points = [];

  for (let i = startIdx; i < ref.length; i += 1) {
    const isLast = i === ref.length - 1;
    const cap = stocks.reduce((sum, s) => {
      const p = isLast ? (prices[s.ticker] ?? s.basePrice) : (dailyHistory[s.ticker]?.[i]?.price ?? s.basePrice);
      return sum + p * s.sharesCr;
    }, 0);
    points.push({
      label: ref[i].label,
      value: Number((cap * indexMultiplier).toFixed(2)),
    });
  }
  return points;
}

export function stepLiveTick(stocks, prices, rng = Math.random) {
  const nextPrices = { ...prices };
  const flashes = {};

  for (const stock of stocks) {
    const current = prices[stock.ticker] ?? stock.basePrice;
    const stepScale = stock.sigma / Math.sqrt(252 * 45);
    const pctMove = gaussian(rng) * stepScale;
    const rawNext = Math.max(10, current * (1 + pctMove));
    const rounded = Number(rawNext.toFixed(2));
    nextPrices[stock.ticker] = rounded;

    if (rounded > current) flashes[stock.ticker] = 'up';
    else if (rounded < current) flashes[stock.ticker] = 'down';
    else flashes[stock.ticker] = null;
  }

  return { nextPrices, flashes };
}

const POSITIVE_CATALYSTS = [
  'strong quarterly numbers',
  'major enterprise order win',
  'margin expansion guidance',
  'new capacity expansion launch',
  'analyst consensus upgrade',
];

const NEGATIVE_CATALYSTS = [
  'softer quarterly margin outlook',
  'input cost headwinds',
  'guidance trim on delayed shipments',
  'profit booking after recent rally',
  'sector-wide regulatory review',
];

export function generateNewsEvent(stocks, prices, rng = Math.random) {
  const idx = Math.floor(rng() * stocks.length);
  const stock = stocks[idx];
  const current = prices[stock.ticker] ?? stock.basePrice;
  const isPositive = rng() >= 0.42;
  const magnitudePct = 2.4 + rng() * 2.2; // 2.4% to 4.6%
  const signedPct = isPositive ? magnitudePct : -magnitudePct;
  const nextPrice = Number(Math.max(10, current * (1 + signedPct / 100)).toFixed(2));

  const catalysts = isPositive ? POSITIVE_CATALYSTS : NEGATIVE_CATALYSTS;
  const reason = catalysts[Math.floor(rng() * catalysts.length)];
  const verb = isPositive ? 'jumps' : 'dips';
  const headline = `${stock.ticker} ${verb} ${magnitudePct.toFixed(1)}% on ${reason} (simulated)`;

  return {
    ticker: stock.ticker,
    nextPrice,
    pctChange: signedPct,
    direction: isPositive ? 'up' : 'down',
    headline,
  };
}
