import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowDown, ArrowUp, ArrowUpDown, Briefcase } from 'lucide-react';
import { ChangeBadge } from '../components/ChangeBadge';
import { HoldingDrawer } from '../components/HoldingDrawer';
import { PriceDisplay } from '../components/PriceDisplay';
import { Sparkline } from '../components/Sparkline';
import { STOCK_MAP } from '../data/stocks';
import { useMarketStore } from '../store/useMarketStore';
import { calcHoldingMetrics, calcPortfolioMetrics, calcWeights } from '../utils/finance';
import { formatINR } from '../utils/format';

const COLUMNS = [
  { key: 'ticker', label: 'Holding', align: 'left' },
  { key: 'quantity', label: 'Qty', align: 'right' },
  { key: 'avgBuyPrice', label: 'Avg Buy', align: 'right' },
  { key: 'currentPrice', label: 'Current Price', align: 'right' },
  { key: 'dayChangePct', label: 'Day Change', align: 'right' },
  { key: 'unrealizedPnL', label: 'P&L', align: 'right' },
  { key: 'weight', label: 'Weight', align: 'right' },
];

export function Portfolio() {
  const [sortKey, setSortKey] = useState('marketValue');
  const [sortDir, setSortDir] = useState('desc');
  const [selectedTicker, setSelectedTicker] = useState(null);

  const holdings = useMarketStore((s) => s.holdings);
  const cash = useMarketStore((s) => s.cash);
  const prices = useMarketStore((s) => s.prices);
  const prevCloses = useMarketStore((s) => s.prevCloses);
  const flashes = useMarketStore((s) => s.flashes);
  const intradayHistory = useMarketStore((s) => s.intradayHistory);
  const setActivePage = useMarketStore((s) => s.setActivePage);

  const portfolioMetrics = useMemo(
    () => calcPortfolioMetrics(holdings, prices, prevCloses, cash),
    [holdings, prices, prevCloses, cash],
  );

  const rows = useMemo(() => {
    const weights = calcWeights(holdings, prices);
    const weightMap = Object.fromEntries(weights.map((w) => [w.ticker, w.weight]));

    const enriched = holdings.map((h) => {
      const stock = STOCK_MAP[h.ticker];
      const currentPrice = prices[h.ticker] ?? h.avgBuyPrice;
      const prevClose = prevCloses[h.ticker] ?? currentPrice;
      const m = calcHoldingMetrics(h, currentPrice, prevClose);
      return {
        ...h,
        name: stock?.name ?? h.ticker,
        sector: stock?.sector ?? 'Equity',
        currentPrice,
        weight: weightMap[h.ticker] ?? 0,
        spark: intradayHistory[h.ticker] ?? [],
        ...m,
      };
    });

    return enriched.sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (typeof valA === 'string') {
        return sortDir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortDir === 'asc' ? valA - valB : valB - valA;
    });
  }, [holdings, prices, prevCloses, intradayHistory, sortKey, sortDir]);

  const handleSort = (key) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'ticker' ? 'asc' : 'desc');
    }
  };

  const selectedWeight = rows.find((r) => r.ticker === selectedTicker)?.weight ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] uppercase tracking-widest text-[#6B6A68] font-medium">
          Holdings Ledger
        </span>
        <h1 className="font-display font-light text-3xl sm:text-4xl text-[#181615] tracking-tight mt-0.5">
          Paper Portfolio
        </h1>
      </div>

      {/* Portfolio Summary Strip */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-3xl bg-[#FFF6CC] p-5">
          <div className="text-xs uppercase tracking-wider text-[#181615]/65">Holdings Value</div>
          <div className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#181615]">
            {formatINR(portfolioMetrics.holdingsValue)}
          </div>
        </div>
        <div className="rounded-3xl bg-[#E0ECFF] p-5">
          <div className="text-xs uppercase tracking-wider text-[#181615]/65">Invested Capital</div>
          <div className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#181615]">
            {formatINR(portfolioMetrics.investedTotal)}
          </div>
        </div>
        <div className="rounded-3xl bg-[#FFE9DB] p-5">
          <div className="text-xs uppercase tracking-wider text-[#181615]/65">Unrealized P&L</div>
          <div className="mt-2">
            <ChangeBadge
              amount={portfolioMetrics.totalUnrealizedPnL}
              pct={portfolioMetrics.totalUnrealizedPnLPct}
              size="md"
            />
          </div>
        </div>
        <div className="rounded-3xl bg-[#F7EBF3] p-5">
          <div className="text-xs uppercase tracking-wider text-[#181615]/65">Available Cash</div>
          <div className="mt-1.5 font-display text-2xl font-semibold tabular-nums text-[#181615]">
            {formatINR(cash)}
          </div>
        </div>
      </motion.div>

      {/* Holdings Table */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="arch-card rounded-3xl overflow-hidden"
      >
        <div className="px-5 sm:px-7 py-4 border-b border-[#ECEEF2] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Briefcase className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
            <h2 className="font-display text-lg font-medium text-[#181615]">
              Holdings ({rows.length})
            </h2>
          </div>
          <span className="text-xs text-[#6B6A68]">
            Click any row for position chart &amp; transaction history
          </span>
        </div>

        {rows.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <p className="text-sm text-[#6B6A68]">
              You have no open holdings in your paper portfolio.
            </p>
            <button
              type="button"
              onClick={() => setActivePage('trade')}
              className="px-5 py-2.5 rounded-full bg-[#FF5400] text-white text-xs font-semibold"
            >
              Buy Your First Paper Stock
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="border-b border-[#ECEEF2] bg-[#F8F9FB] text-[11px] uppercase tracking-wider text-[#6B6A68]">
                  {COLUMNS.map((col) => {
                    const active = sortKey === col.key;
                    const SortIcon = !active
                      ? ArrowUpDown
                      : sortDir === 'asc'
                      ? ArrowUp
                      : ArrowDown;
                    return (
                      <th
                        key={col.key}
                        className={`py-3.5 px-4 font-semibold ${
                          col.align === 'right' ? 'text-right' : 'text-left'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSort(col.key)}
                          className={`inline-flex items-center gap-1 hover:text-[#181615] transition-colors ${
                            col.align === 'right' ? 'flex-row-reverse' : ''
                          }`}
                        >
                          <span>{col.label}</span>
                          <SortIcon
                            className={`w-3 h-3 ${active ? 'text-[#FF5400]' : 'opacity-50'}`}
                            aria-hidden="true"
                          />
                        </button>
                      </th>
                    );
                  })}
                  <th className="py-3.5 px-4 text-right font-semibold">1D Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEF2] text-sm">
                {rows.map((row) => (
                  <tr
                    key={row.ticker}
                    onClick={() => setSelectedTicker(row.ticker)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedTicker(row.ticker);
                      }
                    }}
                    tabIndex={0}
                    role="button"
                    aria-label={`Inspect ${row.name} (${row.ticker}) holding`}
                    className="hover:bg-[#F5F6F8] focus:bg-[#F5F6F8] focus:outline-none cursor-pointer transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#F5F6F8] border border-[#E7E8EC] flex items-center justify-center font-display font-bold text-xs text-[#181615] shrink-0">
                          {row.ticker}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[#181615] truncate">
                            {row.name}
                          </div>
                          <div className="text-[11px] text-[#6B6A68]">{row.sector}</div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right font-medium tabular-nums text-[#181615]">
                      {row.quantity}
                    </td>

                    <td className="py-3.5 px-4 text-right text-[#6B6A68] tabular-nums">
                      {formatINR(row.avgBuyPrice)}
                    </td>

                    <td className="py-3.5 px-4 text-right font-semibold text-[#181615]">
                      <PriceDisplay
                        value={row.currentPrice}
                        flash={flashes[row.ticker]}
                      />
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex flex-col items-end">
                        <ChangeBadge pct={row.dayChangePct} size="xs" />
                        <span className="text-[11px] text-[#6B6A68] tabular-nums mt-0.5">
                          {formatINR(row.dayChangeValue, { showSign: true })}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex flex-col items-end">
                        <ChangeBadge amount={row.unrealizedPnL} size="xs" />
                        <span
                          className={`text-[11px] tabular-nums mt-0.5 ${
                            row.unrealizedPnL >= 0 ? 'text-[#0F9D58]' : 'text-[#E11D48]'
                          }`}
                        >
                          {row.unrealizedPnLPct >= 0 ? '+' : ''}
                          {row.unrealizedPnLPct.toFixed(2)}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs font-medium tabular-nums text-[#181615]">
                          {row.weight.toFixed(1)}%
                        </span>
                        <div className="w-20 h-1.5 rounded-full bg-[#ECEEF2] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#FF5400]"
                            style={{ width: `${Math.min(100, row.weight)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex justify-end">
                        <Sparkline
                          data={row.spark}
                          positive={row.dayChangePct >= 0}
                          width={84}
                          height={26}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.section>

      <HoldingDrawer
        ticker={selectedTicker}
        weight={selectedWeight}
        onClose={() => setSelectedTicker(null)}
      />
    </div>
  );
}
