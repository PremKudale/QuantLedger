import { describe, expect, it } from 'vitest';
import {
  calcDiversificationScore,
  calcHoldingMetrics,
  calcPortfolioMetrics,
  calcRiskScore,
  calcSectorAllocation,
  calcWeights,
  calcWhatIfProjection,
} from './finance.js';

const mockStockMap = {
  RELIANCE: { ticker: 'RELIANCE', sector: 'Energy & Telecom', sigma: 0.23, beta: 1.2 },
  ITC: { ticker: 'ITC', sector: 'Consumer', sigma: 0.14, beta: 0.8 },
  TCS: { ticker: 'TCS', sector: 'Technology', sigma: 0.18, beta: 1.1 },
};

describe('finance pure calculations', () => {
  it('computes holding P&L and day change accurately', () => {
    const result = calcHoldingMetrics(
      { ticker: 'RELIANCE', quantity: 10, avgBuyPrice: 1000 },
      1200,
      1150,
    );
    expect(result.marketValue).toBe(12000);
    expect(result.investedValue).toBe(10000);
    expect(result.unrealizedPnL).toBe(2000);
    expect(result.unrealizedPnLPct).toBeCloseTo(20, 4);
    expect(result.dayChangeValue).toBe(500);
    expect(result.dayChangePct).toBeCloseTo((50 / 1150) * 100, 4);
  });

  it('aggregates portfolio metrics including cash balance', () => {
    const holdings = [
      { ticker: 'RELIANCE', quantity: 10, avgBuyPrice: 1000 },
      { ticker: 'ITC', quantity: 20, avgBuyPrice: 500 },
    ];
    const prices = { RELIANCE: 1100, ITC: 450 };
    const prevCloses = { RELIANCE: 1050, ITC: 460 };

    const metrics = calcPortfolioMetrics(holdings, prices, prevCloses, 50000);
    expect(metrics.holdingsValue).toBe(20000);
    expect(metrics.investedTotal).toBe(20000);
    expect(metrics.totalUnrealizedPnL).toBe(0);
    expect(metrics.dayChangeValue).toBe(10 * 50 + 20 * -10);
    expect(metrics.totalPortfolioValue).toBe(70000);
  });

  it('computes holding weights summing to 100%', () => {
    const holdings = [
      { ticker: 'RELIANCE', quantity: 10, avgBuyPrice: 100 },
      { ticker: 'ITC', quantity: 30, avgBuyPrice: 100 },
    ];
    const prices = { RELIANCE: 200, ITC: 200 };
    const weights = calcWeights(holdings, prices);
    expect(weights[0].weight).toBeCloseTo(25, 4);
    expect(weights[1].weight).toBeCloseTo(75, 4);
  });

  it('calculates sector allocation and diversification score', () => {
    const holdings = [
      { ticker: 'RELIANCE', quantity: 10, avgBuyPrice: 1000 },
      { ticker: 'ITC', quantity: 10, avgBuyPrice: 1000 },
      { ticker: 'TCS', quantity: 10, avgBuyPrice: 1000 },
    ];
    const prices = { RELIANCE: 1000, ITC: 1000, TCS: 1000 };

    const sectors = calcSectorAllocation(holdings, prices, mockStockMap);
    expect(sectors).toHaveLength(3);
    expect(sectors[0].weight).toBeCloseTo(33.3333, 2);

    const divScore = calcDiversificationScore(holdings, prices, mockStockMap);
    expect(divScore).toBeGreaterThan(30);
    expect(divScore).toBeLessThanOrEqual(100);

    const risk = calcRiskScore(holdings, prices, mockStockMap);
    expect(risk.score).toBeGreaterThan(0);
    expect(['Low', 'Moderate', 'Elevated', 'High']).toContain(risk.label);
  });

  it('projects what-if scenario weighted by beta while keeping cash unchanged', () => {
    const holdings = [{ ticker: 'RELIANCE', quantity: 10, avgBuyPrice: 1000 }];
    const prices = { RELIANCE: 1000 };
    const proj = calcWhatIfProjection(holdings, prices, mockStockMap, 5000, 10);

    // RELIANCE beta = 1.2 => +12% on 10,000 = 11,200 + 5,000 cash = 16,200
    expect(proj.projectedHoldingsValue).toBeCloseTo(11200, 2);
    expect(proj.projectedTotalValue).toBeCloseTo(16200, 2);
    expect(proj.valueDelta).toBeCloseTo(1200, 2);
  });
});
