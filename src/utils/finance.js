/**
 * Pure portfolio & risk calculation helpers for FolioLive.
 */

export function calcHoldingMetrics(holding, currentPrice, prevClose) {
  const qty = Number(holding?.quantity) || 0;
  const avgBuy = Number(holding?.avgBuyPrice) || 0;
  const price = Number(currentPrice) || 0;
  const prev = Number(prevClose) || price;

  const marketValue = qty * price;
  const investedValue = qty * avgBuy;
  const unrealizedPnL = marketValue - investedValue;
  const unrealizedPnLPct = investedValue > 0 ? (unrealizedPnL / investedValue) * 100 : 0;

  const dayChangePerShare = price - prev;
  const dayChangeValue = qty * dayChangePerShare;
  const dayChangePct = prev > 0 ? (dayChangePerShare / prev) * 100 : 0;

  return {
    marketValue,
    investedValue,
    unrealizedPnL,
    unrealizedPnLPct,
    dayChangeValue,
    dayChangePct,
  };
}

export function calcPortfolioMetrics(holdings, prices, prevCloses, cash = 0) {
  let holdingsValue = 0;
  let investedTotal = 0;
  let dayChangeValue = 0;
  let prevHoldingsValue = 0;

  for (const h of holdings) {
    const price = prices[h.ticker] ?? h.avgBuyPrice;
    const prev = prevCloses[h.ticker] ?? price;
    const m = calcHoldingMetrics(h, price, prev);
    holdingsValue += m.marketValue;
    investedTotal += m.investedValue;
    dayChangeValue += m.dayChangeValue;
    prevHoldingsValue += h.quantity * prev;
  }

  const totalUnrealizedPnL = holdingsValue - investedTotal;
  const totalUnrealizedPnLPct = investedTotal > 0 ? (totalUnrealizedPnL / investedTotal) * 100 : 0;
  const dayChangePct = prevHoldingsValue > 0 ? (dayChangeValue / prevHoldingsValue) * 100 : 0;
  const totalPortfolioValue = holdingsValue + cash;

  return {
    holdingsValue,
    investedTotal,
    totalPortfolioValue,
    totalUnrealizedPnL,
    totalUnrealizedPnLPct,
    dayChangeValue,
    dayChangePct,
    cash,
  };
}

export function calcWeights(holdings, prices) {
  const enriched = holdings.map((h) => {
    const price = prices[h.ticker] ?? h.avgBuyPrice;
    return {
      ticker: h.ticker,
      marketValue: h.quantity * price,
    };
  });
  const total = enriched.reduce((sum, item) => sum + item.marketValue, 0);

  return enriched.map((item) => ({
    ...item,
    weight: total > 0 ? (item.marketValue / total) * 100 : 0,
  }));
}

export function calcSectorAllocation(holdings, prices, stockMap) {
  const sectorTotals = {};
  let total = 0;

  for (const h of holdings) {
    const price = prices[h.ticker] ?? h.avgBuyPrice;
    const value = h.quantity * price;
    const sector = stockMap[h.ticker]?.sector ?? 'Other';
    sectorTotals[sector] = (sectorTotals[sector] || 0) + value;
    total += value;
  }

  return Object.entries(sectorTotals)
    .map(([sector, value]) => ({
      sector,
      value,
      weight: total > 0 ? (value / total) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);
}

export function calcPortfolioVolatility(holdings, prices, stockMap) {
  const weights = calcWeights(holdings, prices);
  if (weights.length === 0) return 0;

  // Weighted average annualized volatility (%) with mild diversification factor
  let weightedSigma = 0;
  let sumSqWeights = 0;
  for (const w of weights) {
    const frac = w.weight / 100;
    const sigma = (stockMap[w.ticker]?.sigma ?? 0.25) * 100;
    weightedSigma += frac * sigma;
    sumSqWeights += frac * frac;
  }

  // Account for partial correlation (~0.45 avg pairwise correlation)
  const diversificationFactor = Math.sqrt(0.45 + 0.55 * sumSqWeights);
  return weightedSigma * diversificationFactor;
}

export function calcDiversificationScore(holdings, prices, stockMap) {
  if (!holdings || holdings.length === 0) return 0;
  const weights = calcWeights(holdings, prices);
  const sectors = calcSectorAllocation(holdings, prices, stockMap);

  // HHI ranges from 1/N to 1
  const hhi = weights.reduce((acc, w) => {
    const f = w.weight / 100;
    return acc + f * f;
  }, 0);

  // Evenness score: 1 - hhi mapped up to 60 pts
  const effectivePositions = hhi > 0 ? 1 / hhi : 0;
  const positionScore = Math.min(55, (effectivePositions / 8) * 55);
  const sectorScore = Math.min(45, (sectors.length / 6) * 45);

  return Math.round(Math.min(100, positionScore + sectorScore));
}

export function calcRiskScore(holdings, prices, stockMap) {
  if (!holdings || holdings.length === 0) {
    return {
      score: 0,
      label: 'None',
      volatilityPct: 0,
      concentrationPct: 0,
    };
  }

  const weights = calcWeights(holdings, prices);
  const maxWeight = Math.max(...weights.map((w) => w.weight), 0);
  const volatilityPct = calcPortfolioVolatility(holdings, prices, stockMap);

  // Map volatility (10%..38%) -> 0..70, concentration (maxWeight 12%..60%) -> 0..30
  const volComponent = Math.min(70, Math.max(0, ((volatilityPct - 10) / 28) * 70));
  const concComponent = Math.min(30, Math.max(0, ((maxWeight - 12) / 48) * 30));
  const score = Math.round(Math.min(100, volComponent + concComponent));

  let label = 'Low';
  if (score >= 72) label = 'High';
  else if (score >= 48) label = 'Elevated';
  else if (score >= 25) label = 'Moderate';

  return {
    score,
    label,
    volatilityPct,
    concentrationPct: maxWeight,
  };
}

export function calcWhatIfProjection(holdings, prices, stockMap, cash, marketMovePct) {
  const moveFrac = (Number(marketMovePct) || 0) / 100;
  let currentHoldingsValue = 0;
  let projectedHoldingsValue = 0;

  for (const h of holdings) {
    const price = prices[h.ticker] ?? h.avgBuyPrice;
    const value = h.quantity * price;
    const beta = stockMap[h.ticker]?.beta ?? 1.0;
    const stockMove = Math.max(-0.95, moveFrac * beta);
    currentHoldingsValue += value;
    projectedHoldingsValue += value * (1 + stockMove);
  }

  const currentTotalValue = currentHoldingsValue + cash;
  const projectedTotalValue = projectedHoldingsValue + cash;
  const valueDelta = projectedTotalValue - currentTotalValue;
  const pctDelta = currentTotalValue > 0 ? (valueDelta / currentTotalValue) * 100 : 0;

  return {
    currentHoldingsValue,
    projectedHoldingsValue,
    currentTotalValue,
    projectedTotalValue,
    valueDelta,
    pctDelta,
  };
}
