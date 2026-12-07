import { describe, expect, it } from 'vitest';
import { STOCKS } from '../data/stocks.js';
import { generateMarketDataset } from './market.js';
import { fitRidgeRegression, solveLinearSystem, trainAndForecastStock } from './mlPredictor.js';

describe('in-browser Ridge Regression ML predictor', () => {
  it('solves linear system and fits Ridge Regression cleanly', () => {
    const x = solveLinearSystem(
      [
        [2, 1],
        [1, 3],
      ],
      [5, 10],
    );
    expect(x[0]).toBeCloseTo(1, 5);
    expect(x[1]).toBeCloseTo(3, 5);

    const X = [
      [1, 1],
      [1, 2],
      [1, 3],
      [1, 4],
    ];
    const y = [3, 5, 7, 9];
    const weights = fitRidgeRegression(X, y, 0.001);
    expect(weights[0]).toBeCloseTo(1, 2);
    expect(weights[1]).toBeCloseTo(2, 2);
  });

  it('produces valid 14-day forecast, accuracy, and feature contributions', () => {
    const ds = generateMarketDataset(STOCKS, 20261207);
    const result = trainAndForecastStock(ds.dailyHistory.TCS, ds.initialPrices.TCS);

    expect(['Bullish', 'Neutral', 'Bearish']).toContain(result.signal);
    expect(result.chartSeries).toHaveLength(34); // 20 history + 14 forecast
    expect(result.directionalAccuracyPct).toBeGreaterThanOrEqual(0);
    expect(result.directionalAccuracyPct).toBeLessThanOrEqual(100);
    expect(result.rmsePct).toBeGreaterThan(0);
    expect(result.featureImpacts).toHaveLength(5);
    expect(result.projected14dPrice).toBeGreaterThan(10);
  });
});
