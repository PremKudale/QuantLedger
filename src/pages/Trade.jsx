import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  BrainCircuit,
  CheckCircle2,
  FlaskConical,
  History,
  ShieldCheck,
} from 'lucide-react';
import { ChangeBadge } from '../components/ChangeBadge';
import { PriceDisplay } from '../components/PriceDisplay';
import { STOCK_MAP, STOCKS } from '../data/stocks';
import { trainAndForecastStock } from '../engine/mlPredictor';
import { useMarketStore } from '../store/useMarketStore';
import { formatINR, formatPercent } from '../utils/format';

export function Trade() {
  const selectedTradeTicker = useMarketStore((s) => s.selectedTradeTicker);
  const setSelectedTradeTicker = useMarketStore((s) => s.setSelectedTradeTicker);
  const prices = useMarketStore((s) => s.prices);
  const prevCloses = useMarketStore((s) => s.prevCloses);
  const flashes = useMarketStore((s) => s.flashes);
  const cash = useMarketStore((s) => s.cash);
  const holdings = useMarketStore((s) => s.holdings);
  const dailyHistory = useMarketStore((s) => s.dailyHistory);
  const transactions = useMarketStore((s) => s.transactions);
  const setActivePage = useMarketStore((s) => s.setActivePage);
  const executeTrade = useMarketStore((s) => s.executeTrade);

  const [side, setSide] = useState('BUY');
  const [quantityInput, setQuantityInput] = useState('10');
  const [feedback, setFeedback] = useState(null);

  const stock = STOCK_MAP[selectedTradeTicker] ?? STOCKS[0];
  const livePrice = prices[stock.ticker] ?? stock.basePrice;
  const prevClose = prevCloses[stock.ticker] ?? livePrice;
  const dayPct = prevClose > 0 ? ((livePrice - prevClose) / prevClose) * 100 : 0;

  const existingHolding = holdings.find((h) => h.ticker === stock.ticker);
  const ownedQty = existingHolding?.quantity ?? 0;

  const mlPreview = useMemo(() => {
    const series = dailyHistory[stock.ticker] ?? [];
    if (series.length < 30) return null;
    return trainAndForecastStock(series, livePrice, { horizon: 14, lambda: 0.8 });
  }, [dailyHistory, stock.ticker, livePrice]);

  const parsedQty = Number(quantityInput);
  const validWholeQty = Number.isInteger(parsedQty) && parsedQty > 0;
  const estimatedTotal = validWholeQty ? parsedQty * livePrice : 0;

  const maxBuyQty = livePrice > 0 ? Math.floor(cash / livePrice) : 0;
  const maxAllowedQty = side === 'BUY' ? maxBuyQty : ownedQty;

  const validationError = useMemo(() => {
    if (!quantityInput.trim()) return 'Enter quantity to preview order.';
    if (!validWholeQty) return 'Quantity must be a positive whole number.';
    if (side === 'BUY' && estimatedTotal > cash) {
      return `Insufficient virtual cash (need ${formatINR(estimatedTotal - cash)} more).`;
    }
    if (side === 'SELL' && parsedQty > ownedQty) {
      return `Insufficient ${stock.ticker} shares (you hold ${ownedQty}).`;
    }
    return null;
  }, [quantityInput, validWholeQty, side, estimatedTotal, cash, parsedQty, ownedQty, stock.ticker]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validationError) return;
    const res = executeTrade({
      ticker: stock.ticker,
      side,
      quantity: parsedQty,
    });
    if (res.ok) {
      setFeedback({
        ok: true,
        text: `${side === 'BUY' ? 'Bought' : 'Sold'} ${parsedQty} ${stock.ticker} for ${formatINR(res.tx.total)}`,
      });
      setTimeout(() => setFeedback(null), 4000);
    } else {
      setFeedback({ ok: false, text: res.error });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] uppercase tracking-widest text-[#6B6A68] font-medium">
          Virtual Execution Desk
        </span>
        <h1 className="font-display font-light text-3xl sm:text-4xl text-[#181615] tracking-tight mt-0.5">
          Paper Trade
        </h1>
      </div>

      {/* Paper Trading Banner */}
      <div className="rounded-3xl bg-[#FFE9DB] border border-[#F8D2BA] px-5 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-2xl bg-[#FF5400] text-white flex items-center justify-center shrink-0">
            <FlaskConical className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="font-display font-semibold text-sm text-[#181615]">
              Paper trading: virtual money
            </div>
            <p className="text-xs text-[#181615]/75">
              Orders execute instantly against simulated prices using your virtual ₹ cash balance.
            </p>
          </div>
        </div>

        <div className="text-right">
          <div className="text-[11px] uppercase tracking-wider text-[#181615]/65">
            Virtual Cash Available
          </div>
          <div className="font-display text-xl font-semibold text-[#181615] tabular-nums">
            {formatINR(cash)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Order Ticket */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-6 arch-card rounded-3xl p-5 sm:p-7"
        >
          <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[#F5F6F8] border border-[#E7E8EC] mb-6">
            <button
              type="button"
              onClick={() => setSide('BUY')}
              className={`py-2.5 rounded-full font-display font-semibold text-sm transition-colors ${
                side === 'BUY'
                  ? 'bg-[#0F9D58] text-white'
                  : 'text-[#6B6A68] hover:text-[#181615]'
              }`}
            >
              Buy {stock.ticker}
            </button>
            <button
              type="button"
              onClick={() => setSide('SELL')}
              className={`py-2.5 rounded-full font-display font-semibold text-sm transition-colors ${
                side === 'SELL'
                  ? 'bg-[#E11D48] text-white'
                  : 'text-[#6B6A68] hover:text-[#181615]'
              }`}
            >
              Sell {stock.ticker}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="trade-stock-select"
                className="block text-xs font-medium uppercase tracking-wider text-[#6B6A68] mb-2"
              >
                Select Stock
              </label>
              <select
                id="trade-stock-select"
                value={stock.ticker}
                onChange={(e) => setSelectedTradeTicker(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-[#F5F6F8] border border-[#E7E8EC] text-sm text-[#181615] focus:outline-none focus:border-[#181615]"
              >
                {STOCKS.map((s) => (
                  <option key={s.ticker} value={s.ticker}>
                    {s.ticker} — {s.name} ({s.sector})
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl bg-[#E0ECFF] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#181615]/70">{stock.name}</div>
                <div className="mt-1 flex items-center gap-2.5">
                  <PriceDisplay
                    value={livePrice}
                    flash={flashes[stock.ticker]}
                    className="font-display text-2xl font-semibold text-[#181615]"
                  />
                  <ChangeBadge pct={dayPct} size="xs" pill />
                </div>
              </div>
              <div className="text-right text-xs space-y-1">
                <div>
                  <span className="text-[#181615]/70">Position: </span>
                  <span className="font-semibold text-[#181615] tabular-nums">
                    {ownedQty} shares
                  </span>
                </div>
                {mlPreview && (
                  <button
                    type="button"
                    onClick={() => setActivePage('insights')}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#181615] font-semibold border border-white/80 hover:border-[#FF5400] transition-colors"
                  >
                    <BrainCircuit className="w-3 h-3 text-[#FF5400]" />
                    <span>
                      ML: {mlPreview.signal} ({formatPercent(mlPreview.predicted5dPct)})
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="trade-qty-input"
                  className="text-xs font-medium uppercase tracking-wider text-[#6B6A68]"
                >
                  Quantity (Shares)
                </label>
                <span className="text-xs text-[#6B6A68] tabular-nums">
                  Max {side === 'BUY' ? 'affordable' : 'sellable'}: {maxAllowedQty}
                </span>
              </div>

              <input
                id="trade-qty-input"
                type="number"
                min="1"
                step="1"
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-[#F5F6F8] border border-[#E7E8EC] text-base font-display font-semibold text-[#181615] tabular-nums focus:outline-none focus:border-[#181615]"
              />

              <div className="mt-2.5 flex flex-wrap gap-2">
                {[1, 5, 10, 25, 50].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setQuantityInput(String(preset))}
                    className="px-3.5 py-1 rounded-full bg-[#F5F6F8] hover:bg-[#ECEEF2] border border-[#E7E8EC] text-xs font-medium text-[#181615] tabular-nums"
                  >
                    {preset}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setQuantityInput(String(Math.max(1, maxAllowedQty)))}
                  disabled={maxAllowedQty <= 0}
                  className="px-3.5 py-1 rounded-full bg-[#FFF6CC] hover:bg-[#fae99d] border border-[#F2E49D] text-xs font-semibold text-[#181615] disabled:opacity-40"
                >
                  Max ({maxAllowedQty})
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-[#F5F6F8] p-4 space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#6B6A68]">Estimated Total</span>
                <span className="font-display text-xl font-semibold text-[#181615] tabular-nums">
                  {formatINR(estimatedTotal)}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs text-[#6B6A68]">
                <span>Projected Cash After Order</span>
                <span className="tabular-nums font-medium text-[#181615]">
                  {formatINR(
                    side === 'BUY' ? cash - estimatedTotal : cash + estimatedTotal,
                  )}
                </span>
              </div>
            </div>

            {validationError && (
              <div
                role="alert"
                className="flex items-center gap-2 text-xs text-[#E11D48] bg-[#FDECEF] border border-[#E11D48]/20 rounded-2xl px-4 py-3"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4 }}
                  className={`flex items-center gap-2 text-xs rounded-2xl px-4 py-3 border ${
                    feedback.ok
                      ? 'bg-[#E6F7EE] border-[#0F9D58]/25 text-[#0F9D58]'
                      : 'bg-[#FDECEF] border-[#E11D48]/25 text-[#E11D48]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="font-medium">{feedback.text}</span>
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={Boolean(validationError)}
              className={`w-full py-3.5 rounded-full font-display font-semibold text-sm text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                side === 'BUY'
                  ? 'bg-[#0F9D58] hover:bg-[#0d8b4d]'
                  : 'bg-[#E11D48] hover:bg-[#c8183f]'
              }`}
            >
              Confirm Paper {side === 'BUY' ? 'Buy' : 'Sell'} Order
            </motion.button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#6B6A68]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF5400]" />
              <span>Zero real funds or brokerage execution</span>
            </div>
          </form>
        </motion.section>

        {/* Recent Paper Orders */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="lg:col-span-6 arch-card rounded-3xl p-5 sm:p-7 flex flex-col"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
              <h2 className="font-display text-xl font-medium text-[#181615]">
                Paper Order History
              </h2>
            </div>
            <span className="text-xs text-[#6B6A68] tabular-nums">
              {transactions.length} orders
            </span>
          </div>

          <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {transactions.map((tx) => (
              <div
                key={tx.id}
                className="rounded-2xl bg-[#F5F6F8] px-4 py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                        tx.side === 'BUY'
                          ? 'bg-[#E6F7EE] text-[#0F9D58]'
                          : 'bg-[#FDECEF] text-[#E11D48]'
                      }`}
                    >
                      {tx.side}
                    </span>
                    <span className="font-display font-semibold text-sm text-[#181615]">
                      {tx.ticker}
                    </span>
                    <span className="text-xs text-[#6B6A68] tabular-nums">
                      × {tx.quantity} @ {formatINR(tx.price)}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#6B6A68] mt-1">
                    {new Date(tx.timestamp).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                    {tx.note ? ` • ${tx.note}` : ''}
                  </div>
                </div>

                <div className="font-display font-semibold text-sm text-[#181615] tabular-nums shrink-0">
                  {formatINR(tx.total)}
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      </div>
    </div>
  );
}
