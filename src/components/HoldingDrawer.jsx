import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeftRight, X } from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { STOCK_MAP } from '../data/stocks';
import { getStockRangeSeries } from '../engine/market';
import { useMarketStore } from '../store/useMarketStore';
import { calcHoldingMetrics } from '../utils/finance';
import { formatINR } from '../utils/format';
import { ChangeBadge } from './ChangeBadge';
import { PriceDisplay } from './PriceDisplay';

const RANGES = ['1D', '1W', '1M', '6M', '1Y'];

export function HoldingDrawer({ ticker, weight = 0, onClose }) {
  const [range, setRange] = useState('1M');

  const holding = useMarketStore((s) => s.holdings.find((h) => h.ticker === ticker));
  const prices = useMarketStore((s) => s.prices);
  const prevCloses = useMarketStore((s) => s.prevCloses);
  const flashes = useMarketStore((s) => s.flashes);
  const dailyHistory = useMarketStore((s) => s.dailyHistory);
  const intradayHistory = useMarketStore((s) => s.intradayHistory);
  const transactions = useMarketStore((s) => s.transactions);
  const openTradeForTicker = useMarketStore((s) => s.openTradeForTicker);

  const stock = ticker ? STOCK_MAP[ticker] : null;
  const price = ticker ? prices[ticker] ?? stock?.basePrice ?? 0 : 0;
  const prev = ticker ? prevCloses[ticker] ?? price : 0;

  const series = useMemo(() => {
    if (!ticker) return [];
    return getStockRangeSeries(
      dailyHistory[ticker],
      intradayHistory[ticker],
      range,
      price,
    );
  }, [ticker, dailyHistory, intradayHistory, range, price]);

  const metrics = useMemo(() => {
    if (!holding) return null;
    return calcHoldingMetrics(holding, price, prev);
  }, [holding, price, prev]);

  const tickerTx = useMemo(
    () => transactions.filter((tx) => tx.ticker === ticker),
    [transactions, ticker],
  );

  return (
    <AnimatePresence>
      {ticker && stock && holding && metrics && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-[#181615]/30 backdrop-blur-xs"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            aria-label={`${stock.name} holding details`}
            className="fixed right-0 top-0 bottom-0 z-50 w-full max-w-lg bg-white border-l border-[#E7E8EC] shadow-elevated flex flex-col overflow-y-auto"
          >
            <div className="p-5 sm:p-6 border-b border-[#ECEEF2] flex items-start justify-between gap-4 sticky top-0 bg-white/95 backdrop-blur-md z-10">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl font-semibold text-[#181615]">
                    {stock.ticker}
                  </span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-[#E0ECFF] text-[#181615]">
                    {stock.sector}
                  </span>
                </div>
                <p className="text-sm text-[#6B6A68] mt-0.5">{stock.name}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close position drawer"
                className="p-2 rounded-xl bg-[#F5F6F8] hover:bg-[#ECEEF2] text-[#181615]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              <div>
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <PriceDisplay
                    value={price}
                    flash={flashes[ticker]}
                    className="font-display text-3xl font-semibold text-[#181615]"
                  />
                  <ChangeBadge amount={price - prev} pct={metrics.dayChangePct} pill />
                </div>

                <div className="mt-4 flex items-center gap-1.5">
                  {RANGES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRange(r)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                        range === r
                          ? 'bg-[#181615] text-white'
                          : 'bg-[#F5F6F8] text-[#6B6A68] hover:text-[#181615]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                <div className="mt-3 h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={series}>
                      <defs>
                        <linearGradient id="drawerOrangeGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#FF5400" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#FF5400" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis
                        dataKey="label"
                        tick={{ fill: '#6B6A68', fontSize: 10 }}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={24}
                      />
                      <YAxis domain={['auto', 'auto']} hide />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#E7E8EC',
                          borderRadius: '14px',
                          fontSize: '12px',
                          color: '#181615',
                          boxShadow: '0 8px 24px rgba(24,22,21,0.08)',
                        }}
                        formatter={(val) => [formatINR(val), stock.ticker]}
                      />
                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke="#FF5400"
                        strokeWidth={2}
                        fill="url(#drawerOrangeGrad)"
                        isAnimationActive={false}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F5F6F8] p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#6B6A68]">
                    Shares Held
                  </div>
                  <div className="mt-1 font-display text-lg font-semibold tabular-nums text-[#181615]">
                    {holding.quantity}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F5F6F8] p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#6B6A68]">
                    Portfolio Weight
                  </div>
                  <div className="mt-1 font-display text-lg font-semibold tabular-nums text-[#181615]">
                    {weight.toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F5F6F8] p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#6B6A68]">
                    Avg Buy Price
                  </div>
                  <div className="mt-1 font-display text-lg font-semibold tabular-nums text-[#181615]">
                    {formatINR(holding.avgBuyPrice)}
                  </div>
                </div>
                <div className="rounded-2xl bg-[#F5F6F8] p-4">
                  <div className="text-[11px] uppercase tracking-wider text-[#6B6A68]">
                    Market Value
                  </div>
                  <div className="mt-1 font-display text-lg font-semibold tabular-nums text-[#181615]">
                    {formatINR(metrics.marketValue)}
                  </div>
                </div>
                <div className="col-span-2 rounded-2xl bg-[#FFF6CC] p-4 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] uppercase tracking-wider text-[#6B6A68]">
                      Unrealized P&L
                    </div>
                    <div className="text-xs text-[#6B6A68] mt-0.5 tabular-nums">
                      Invested {formatINR(metrics.investedValue)}
                    </div>
                  </div>
                  <ChangeBadge
                    amount={metrics.unrealizedPnL}
                    pct={metrics.unrealizedPnLPct}
                    size="md"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  openTradeForTicker(ticker);
                }}
                className="w-full py-3.5 rounded-full bg-[#FF5400] text-white font-semibold text-sm flex items-center justify-center gap-2 hover:bg-[#e54b00] transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" />
                Trade {ticker} (Paper)
              </button>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#181615] mb-3">
                  Transaction History
                </h3>
                {tickerTx.length === 0 ? (
                  <p className="text-xs text-[#6B6A68]">No transactions recorded yet.</p>
                ) : (
                  <div className="space-y-2">
                    {tickerTx.map((tx) => (
                      <div
                        key={tx.id}
                        className="rounded-2xl bg-[#F5F6F8] px-4 py-3 flex items-center justify-between text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-semibold px-2 py-0.5 rounded-full ${
                                tx.side === 'BUY'
                                  ? 'bg-[#E6F7EE] text-[#0F9D58]'
                                  : 'bg-[#FDECEF] text-[#E11D48]'
                              }`}
                            >
                              {tx.side}
                            </span>
                            <span className="font-medium text-[#181615] tabular-nums">
                              {tx.quantity} shares @ {formatINR(tx.price)}
                            </span>
                          </div>
                          <div className="text-[#6B6A68] mt-1">
                            {new Date(tx.timestamp).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                            {tx.note ? ` • ${tx.note}` : ''}
                          </div>
                        </div>
                        <div className="font-semibold text-[#181615] tabular-nums">
                          {formatINR(tx.total)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
