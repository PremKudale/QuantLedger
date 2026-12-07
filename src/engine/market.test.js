import { describe, expect, it } from 'vitest';
import { STOCKS } from '../data/stocks.js';
import {
  computeFolioIndexValue,
  generateMarketDataset,
  generateNewsEvent,
  getStockRangeSeries,
  stepLiveTick,
} from './market.js';

describe('simulated market engine', () => {
  it('generates deterministic 1Y histories for the same seed', () => {
    const a = generateMarketDataset(STOCKS, 20261207);
    const b = generateMarketDataset(STOCKS, 20261207);
    expect(a.initialPrices).toEqual(b.initialPrices);
    expect(a.dailyHistory.RELIANCE).toEqual(b.dailyHistory.RELIANCE);
    expect(a.dailyHistory.RELIANCE.length).toBe(252);
  });

  it('derives all expected range series cleanly', () => {
    const ds = generateMarketDataset(STOCKS, 20261207);
    const live = ds.initialPrices.TCS;
    expect(getStockRangeSeries(ds.dailyHistory.TCS, ds.intradayHistory.TCS, '1D', live)).toHaveLength(26);
    expect(getStockRangeSeries(ds.dailyHistory.TCS, ds.intradayHistory.TCS, '1W', live)).toHaveLength(6);
    expect(getStockRangeSeries(ds.dailyHistory.TCS, ds.intradayHistory.TCS, '1M', live)).toHaveLength(22);
    expect(getStockRangeSeries(ds.dailyHistory.TCS, ds.intradayHistory.TCS, '6M', live)).toHaveLength(126);
    expect(getStockRangeSeries(ds.dailyHistory.TCS, ds.intradayHistory.TCS, '1Y', live)).toHaveLength(252);
  });

  it('computes FOLIO 50 index, live ticks, and news events without NaN', () => {
    const ds = generateMarketDataset(STOCKS, 20261207);
    const idx = computeFolioIndexValue(STOCKS, ds.initialPrices, ds.indexMultiplier);
    expect(idx).toBeGreaterThan(1000);

    const { nextPrices } = stepLiveTick(STOCKS, ds.initialPrices);
    for (const s of STOCKS) {
      expect(nextPrices[s.ticker]).toBeGreaterThanOrEqual(10);
    }

    const news = generateNewsEvent(STOCKS, nextPrices);
    expect(news.headline).toContain('(simulated)');
    expect(news.nextPrice).toBeGreaterThanOrEqual(10);
  });
});
