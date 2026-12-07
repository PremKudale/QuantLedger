import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { PieChart as PieIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChangeBadge } from '../components/ChangeBadge';
import { PriceDisplay } from '../components/PriceDisplay';
import { Sparkline } from '../components/Sparkline';
import { StatCard } from '../components/StatCard';
import { TickerTape } from '../components/TickerTape';
import { STOCK_MAP, STOCKS } from '../data/stocks';
import {
  computeFolioIndexValue,
  getFolioIndexSeries,
  getPortfolioRangeSeries,
} from '../engine/market';
import { useMarketStore } from '../store/useMarketStore';
import {
  calcPortfolioMetrics,
  calcSectorAllocation,
  calcWeights,
} from '../utils/finance';
import { formatCompact, formatINR, formatNumberIN } from '../utils/format';

const RANGES = ['1D', '1W', '1M', '6M', '1Y'];

const DONUT_COLORS = [
  '#FF5400',
  '#4B93CA',
  '#0F9D58',
  '#181615',
  '#D9822B',
  '#7D8FA9',
  '#C94A6A',
  '#6B9F78',
  '#9B7EDE',
];

const PortfolioChart = React.memo(function PortfolioChart({ data }) {
  return (
    <div className="h-64 sm:h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 4, bottom: 0 }}>
          <defs>
            <linearGradient id="portfolioOrangeArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF5400" stopOpacity={0.24} />
              <stop offset="95%" stopColor="#FF5400" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#ECEEF2" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: '#6B6A68', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={28}
          />
          <YAxis
            domain={['auto', 'auto']}
            tick={{ fill: '#6B6A68', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={62}
            tickFormatter={(v) => formatCompact(v)}
          />
          <Tooltip
            cursor={{ stroke: 'rgba(255, 84, 0, 0.35)', strokeDasharray: '4 4' }}
            contentStyle={{
              backgroundColor: '#FFFFFF',
              borderColor: '#E7E8EC',
              borderRadius: '14px',
              color: '#181615',
              fontSize: '12px',
              boxShadow: '0 8px 24px rgba(24,22,21,0.08)',
            }}
            formatter={(val) => [formatINR(val), 'Portfolio Value']}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#FF5400"
            strokeWidth={2.4}
            fill="url(#portfolioOrangeArea)"
            animationDuration={750}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
});

export function Dashboard() {
  const [range, setRange] = useState('1M');
  const [allocMode, setAllocMode] = useState('stock');

  const holdings = useMarketStore((s) => s.holdings);
  const cash = useMarketStore((s) => s.cash);
  const prices = useMarketStore((s) => s.prices);
  const prevCloses = useMarketStore((s) => s.prevCloses);
  const flashes = useMarketStore((s) => s.flashes);
  const dailyHistory = useMarketStore((s) => s.dailyHistory);
  const intradayHistory = useMarketStore((s) => s.intradayHistory);
  const indexMultiplier = useMarketStore((s) => s.indexMultiplier);
  const openTradeForTicker = useMarketStore((s) => s.openTradeForTicker);

  const metrics = useMemo(
    () => calcPortfolioMetrics(holdings, prices, prevCloses, cash),
    [holdings, prices, prevCloses, cash],
  );

  const portfolioSeries = useMemo(
    () =>
      getPortfolioRangeSeries(
        holdings,
        dailyHistory,
        intradayHistory,
        prices,
        cash,
        range,
      ),
    [holdings, dailyHistory, intradayHistory, prices, cash, range],
  );

  const stockAllocation = useMemo(() => {
    const weights = calcWeights(holdings, prices);
    return weights
      .map((w) => ({
        name: w.ticker,
        label: STOCK_MAP[w.ticker]?.name ?? w.ticker,
        value: w.marketValue,
        weight: w.weight,
      }))
      .sort((a, b) => b.value - a.value);
  }, [holdings, prices]);

  const sectorAllocation = useMemo(
    () =>
      calcSectorAllocation(holdings, prices, STOCK_MAP).map((s) => ({
        name: s.sector,
        label: s.sector,
        value: s.value,
        weight: s.weight,
      })),
    [holdings, prices],
  );

  const donutData = allocMode === 'stock' ? stockAllocation : sectorAllocation;

  const folioIndexNow = useMemo(
    () => computeFolioIndexValue(STOCKS, prices, indexMultiplier),
    [prices, indexMultiplier],
  );
  const folioIndexPrev = useMemo(
    () => computeFolioIndexValue(STOCKS, prevCloses, indexMultiplier),
    [prevCloses, indexMultiplier],
  );
  const folioIndexDiff = folioIndexNow - folioIndexPrev;
  const folioIndexPct = folioIndexPrev > 0 ? (folioIndexDiff / folioIndexPrev) * 100 : 0;
  const folioIndexSeries = useMemo(
    () =>
      getFolioIndexSeries(
        STOCKS,
        dailyHistory,
        intradayHistory,
        prices,
        indexMultiplier,
        '1D',
      ),
    [dailyHistory, intradayHistory, prices, indexMultiplier],
  );

  const topMovers = useMemo(() => {
    return STOCKS.map((stock) => {
      const price = prices[stock.ticker] ?? stock.basePrice;
      const prev = prevCloses[stock.ticker] ?? price;
      const diff = price - prev;
      const pct = prev > 0 ? (diff / prev) * 100 : 0;
      return {
        ...stock,
        price,
        pct,
        diff,
        spark: intradayHistory[stock.ticker] ?? [],
      };
    })
      .sort((a, b) => Math.abs(b.pct) - Math.abs(a.pct))
      .slice(0, 6);
  }, [prices, prevCloses, intradayHistory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="text-[11px] uppercase tracking-widest text-[#6B6A68] font-medium">
            Portfolio Overview
          </span>
          <h1 className="font-display font-light text-3xl sm:text-4xl text-[#181615] tracking-tight mt-0.5">
            Simulated Market Desk
          </h1>
        </div>
      </div>

      <TickerTape />

      {/* Pastel Architectural Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Value"
          value={metrics.totalPortfolioValue}
          glyph="grid"
          tone="butter"
          delay={0.02}
          badge={
            <ChangeBadge
              amount={metrics.dayChangeValue}
              pct={metrics.dayChangePct}
            />
          }
          subtitle={`Holdings ${formatCompact(metrics.holdingsValue)}`}
        />

        <StatCard
          title="Today's Change"
          value={metrics.dayChangeValue}
          glyph="radial"
          tone="sky"
          delay={0.08}
          badge={<ChangeBadge pct={metrics.dayChangePct} pill />}
          subtitle="vs. previous close"
        />

        <StatCard
          title="Total Return"
          value={metrics.totalUnrealizedPnL}
          glyph="serpentine"
          tone="peach"
          delay={0.14}
          badge={<ChangeBadge pct={metrics.totalUnrealizedPnLPct} pill />}
          subtitle={`Invested ${formatCompact(metrics.investedTotal)}`}
        />

        <StatCard
          title="Cash Balance"
          value={metrics.cash}
          glyph="diamond"
          tone="blush"
          delay={0.2}
          badge={
            <span className="text-xs text-[#181615]/75 font-medium">
              Virtual paper funds
            </span>
          }
          subtitle={`${holdings.length} active positions`}
        />
      </div>

      {/* Main Chart + Allocation Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.12 }}
          className="xl:col-span-2 arch-card rounded-3xl p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl font-medium text-[#181615]">
                Portfolio Performance
              </h2>
              <p className="text-xs text-[#6B6A68] mt-0.5">
                Simulated historical valuation including virtual cash
              </p>
            </div>

            <div
              className="inline-flex items-center rounded-full bg-[#F5F6F8] border border-[#E7E8EC] p-1"
              role="tablist"
              aria-label="Portfolio chart range"
            >
              {RANGES.map((r) => (
                <button
                  key={r}
                  type="button"
                  role="tab"
                  aria-selected={range === r}
                  onClick={() => setRange(r)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    range === r
                      ? 'bg-[#181615] text-white'
                      : 'text-[#6B6A68] hover:text-[#181615]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <PortfolioChart data={portfolioSeries} />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.18 }}
          className="arch-card rounded-3xl p-5 sm:p-7 flex flex-col"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
              <h2 className="font-display text-xl font-medium text-[#181615]">
                Allocation
              </h2>
            </div>

            <div className="inline-flex rounded-full bg-[#F5F6F8] border border-[#E7E8EC] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setAllocMode('stock')}
                className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
                  allocMode === 'stock'
                    ? 'bg-[#181615] text-white'
                    : 'text-[#6B6A68] hover:text-[#181615]'
                }`}
              >
                By Stock
              </button>
              <button
                type="button"
                onClick={() => setAllocMode('sector')}
                className={`px-2.5 py-1 rounded-full font-medium transition-colors ${
                  allocMode === 'sector'
                    ? 'bg-[#181615] text-white'
                    : 'text-[#6B6A68] hover:text-[#181615]'
                }`}
              >
                By Sector
              </button>
            </div>
          </div>

          {donutData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-[#6B6A68] py-12">
              No active stock holdings yet.
            </div>
          ) : (
            <>
              <div className="relative h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={donutData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={82}
                      paddingAngle={2.5}
                      stroke="none"
                      isAnimationActive={false}
                    >
                      {donutData.map((entry, idx) => (
                        <Cell
                          key={entry.name}
                          fill={DONUT_COLORS[idx % DONUT_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#FFFFFF',
                        borderColor: '#E7E8EC',
                        borderRadius: '14px',
                        color: '#181615',
                        fontSize: '12px',
                        boxShadow: '0 8px 24px rgba(24,22,21,0.08)',
                      }}
                      formatter={(val) => formatINR(val)}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] uppercase tracking-wider text-[#6B6A68]">
                    Invested
                  </span>
                  <span className="font-display text-sm font-semibold text-[#181615] tabular-nums">
                    {formatCompact(metrics.holdingsValue)}
                  </span>
                </div>
              </div>

              <div className="mt-2 space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {donutData.map((item, idx) => (
                  <div
                    key={item.name}
                    className="flex items-center justify-between text-xs py-1"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                      />
                      <span className="text-[#181615] truncate">{item.name}</span>
                    </div>
                    <span className="text-[#6B6A68] font-medium tabular-nums">
                      {item.weight.toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </motion.section>
      </div>

      {/* Bottom Row: Top Movers + FOLIO 50 Index Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.22 }}
          className="lg:col-span-2 arch-card rounded-3xl p-5 sm:p-7"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-xl font-medium text-[#181615]">
                Top Movers
              </h2>
              <p className="text-xs text-[#6B6A68]">
                Largest intraday moves across simulated stocks
              </p>
            </div>
            <span className="text-[11px] text-[#6B6A68]">Click any row to trade</span>
          </div>

          <div className="divide-y divide-[#ECEEF2]">
            {topMovers.map((stock) => (
              <button
                key={stock.ticker}
                type="button"
                onClick={() => openTradeForTicker(stock.ticker)}
                className="w-full py-3.5 px-2 -mx-2 rounded-2xl hover:bg-[#F5F6F8] transition-colors flex items-center justify-between gap-3 text-left"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-display font-semibold text-sm text-[#181615]">
                      {stock.ticker}
                    </span>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F5F6F8] text-[#6B6A68] hidden sm:inline">
                      {stock.sector}
                    </span>
                  </div>
                  <div className="text-xs text-[#6B6A68] truncate">{stock.name}</div>
                </div>

                <div className="hidden sm:block shrink-0">
                  <Sparkline
                    data={stock.spark}
                    positive={stock.pct >= 0}
                    width={96}
                    height={28}
                  />
                </div>

                <div className="text-right shrink-0">
                  <PriceDisplay
                    value={stock.price}
                    flash={flashes[stock.ticker]}
                    className="font-semibold text-sm text-[#181615]"
                  />
                  <div className="mt-0.5">
                    <ChangeBadge pct={stock.pct} size="xs" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </motion.section>

        {/* Mini Market Index Card (FOLIO 50) */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.26 }}
          className="rounded-3xl bg-[#F5F6F8] border border-[#E7E8EC] p-5 sm:p-7 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#FF5400]">
                Benchmark Index
              </span>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-white border border-[#E7E8EC] text-[#6B6A68]">
                Cap-Weighted
              </span>
            </div>

            <h2 className="mt-2 font-display text-2xl font-medium text-[#181615]">
              FOLIO 50
            </h2>

            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <span className="font-display text-3xl font-semibold text-[#181615] tabular-nums">
                {formatNumberIN(folioIndexNow, 2)}
              </span>
              <ChangeBadge pct={folioIndexPct} pill />
            </div>

            <p className="text-xs text-[#6B6A68] mt-1 tabular-nums">
              {folioIndexDiff >= 0 ? '+' : ''}
              {formatNumberIN(folioIndexDiff, 2)} pts today
            </p>
          </div>

          <div className="mt-5 h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={folioIndexSeries}>
                <defs>
                  <linearGradient id="folioIndexGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop
                      offset="0%"
                      stopColor={folioIndexDiff >= 0 ? '#0F9D58' : '#E11D48'}
                      stopOpacity={0.22}
                    />
                    <stop
                      offset="95%"
                      stopColor={folioIndexDiff >= 0 ? '#0F9D58' : '#E11D48'}
                      stopOpacity={0}
                    />
                  </linearGradient>
                </defs>
                <YAxis domain={['auto', 'auto']} hide />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E7E8EC',
                    borderRadius: '14px',
                    color: '#181615',
                    fontSize: '12px',
                    boxShadow: '0 8px 24px rgba(24,22,21,0.08)',
                  }}
                  formatter={(val) => [formatNumberIN(val, 2), 'FOLIO 50']}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={folioIndexDiff >= 0 ? '#0F9D58' : '#E11D48'}
                  strokeWidth={2}
                  fill="url(#folioIndexGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 pt-3 border-t border-[#E7E8EC] flex items-center justify-between text-xs text-[#6B6A68]">
            <span>12 NSE blue-chip constituents</span>
            <span className="text-[#181615] font-medium">Live ticking</span>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
