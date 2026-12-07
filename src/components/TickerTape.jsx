import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { STOCKS } from '../data/stocks';
import { useMarketStore } from '../store/useMarketStore';
import { formatINR, formatPercent } from '../utils/format';

export const TickerTape = React.memo(function TickerTape() {
  const prices = useMarketStore((s) => s.prices);
  const prevCloses = useMarketStore((s) => s.prevCloses);
  const isPlaying = useMarketStore((s) => s.isPlaying);
  const openTradeForTicker = useMarketStore((s) => s.openTradeForTicker);

  const items = STOCKS.map((stock) => {
    const price = prices[stock.ticker] ?? stock.basePrice;
    const prev = prevCloses[stock.ticker] ?? price;
    const pct = prev > 0 ? ((price - prev) / prev) * 100 : 0;
    return {
      ticker: stock.ticker,
      price,
      pct,
      isUp: pct >= 0,
    };
  });

  const renderStrip = (keyPrefix) =>
    items.map((item) => {
      const Icon = item.isUp ? ArrowUpRight : ArrowDownRight;
      return (
        <button
          key={`${keyPrefix}-${item.ticker}`}
          type="button"
          onClick={() => openTradeForTicker(item.ticker)}
          className="inline-flex items-center gap-2 px-4 py-2 border-r border-[#E7E8EC] hover:bg-white transition-colors shrink-0"
          title={`Trade ${item.ticker} (paper)`}
        >
          <span className="font-display font-semibold text-xs tracking-wide text-[#181615]">
            {item.ticker}
          </span>
          <span className="text-xs text-[#6B6A68] tabular-nums">
            {formatINR(item.price)}
          </span>
          <span
            className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
              item.isUp ? 'text-[#0F9D58]' : 'text-[#E11D48]'
            }`}
          >
            <Icon className="w-3 h-3" aria-hidden="true" />
            {formatPercent(item.pct)}
          </span>
        </button>
      );
    });

  return (
    <div
      className="ticker-container w-full overflow-hidden rounded-2xl bg-[#F5F6F8] border border-[#E7E8EC]"
      aria-label="Simulated live stock ticker tape"
    >
      <div className={`ticker-track ${!isPlaying ? 'paused' : ''}`}>
        <div className="flex items-center">{renderStrip('a')}</div>
        <div className="flex items-center" aria-hidden="true">
          {renderStrip('b')}
        </div>
      </div>
    </div>
  );
});
