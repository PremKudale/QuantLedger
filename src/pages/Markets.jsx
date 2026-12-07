import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Grid, TrendingDown, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  Treemap,
  XAxis,
  YAxis,
} from 'recharts';
import { ChangeBadge } from '../components/ChangeBadge';
import { PriceDisplay } from '../components/PriceDisplay';
import { Sparkline } from '../components/Sparkline';
import { STOCKS } from '../data/stocks';
import { useMarketStore } from '../store/useMarketStore';
import { formatCompact, formatINR, formatPercent } from '../utils/format';

function getHeatmapColor(pct) {
  if (pct >= 2.2) return '#0B7A44';
  if (pct >= 0.8) return '#0F9D58';
  if (pct > 0) return '#52BA85';
  if (pct <= -2.2) return '#B81437';
  if (pct <= -0.8) return '#E11D48';
  if (pct < 0) return '#EC6B86';
  return '#6B8299';
}

function CustomTreemapNode(props) {
  const { x, y, width, height, name, pct, onSelect } = props;
  if (width < 40 || height < 32 || !name) return null;

  const fill = getHeatmapColor(pct ?? 0);
  const showPct = width >= 60 && height >= 46;

  return (
    <g onClick={() => onSelect?.(name)} style={{ cursor: 'pointer' }}>
      <rect
        x={x + 2}
        y={y + 2}
        width={Math.max(0, width - 4)}
        height={Math.max(0, height - 4)}
        rx={14}
        ry={14}
        fill={fill}
        stroke="#FFFFFF"
        strokeWidth={2.5}
      />
      <text
        x={x + width / 2}
        y={y + height / 2 - (showPct ? 6 : -4)}
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize={width > 90 ? 14 : 11}
        fontWeight="600"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        {name}
      </text>
      {showPct && (
        <text
          x={x + width / 2}
          y={y + height / 2 + 13}
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize={11}
          fontWeight="600"
          opacity={0.95}
        >
          {formatPercent(pct ?? 0)}
        </text>
      )}
    </g>
  );
}

export function Markets() {
  const [tab, setTab] = useState('gainers');

  const prices = useMarketStore((s) => s.prices);
  const prevCloses = useMarketStore((s) => s.prevCloses);
  const flashes = useMarketStore((s) => s.flashes);
  const intradayHistory = useMarketStore((s) => s.intradayHistory);
  const openTradeForTicker = useMarketStore((s) => s.openTradeForTicker);

  const enrichedStocks = useMemo(() => {
    return STOCKS.map((s) => {
      const price = prices[s.ticker] ?? s.basePrice;
      const prev = prevCloses[s.ticker] ?? price;
      const diff = price - prev;
      const pct = prev > 0 ? (diff / prev) * 100 : 0;
      const marketCapCr = price * s.sharesCr;
      return {
        ...s,
        price,
        prev,
        diff,
        pct,
        marketCapCr,
        spark: intradayHistory[s.ticker] ?? [],
      };
    });
  }, [prices, prevCloses, intradayHistory]);

  const treemapData = useMemo(
    () =>
      enrichedStocks.map((s) => ({
        name: s.ticker,
        fullName: s.name,
        size: Math.round(s.marketCapCr),
        pct: s.pct,
        price: s.price,
      })),
    [enrichedStocks],
  );

  const gainers = useMemo(
    () => [...enrichedStocks].sort((a, b) => b.pct - a.pct).slice(0, 6),
    [enrichedStocks],
  );

  const losers = useMemo(
    () => [...enrichedStocks].sort((a, b) => a.pct - b.pct).slice(0, 6),
    [enrichedStocks],
  );

  const sectorPerf = useMemo(() => {
    const map = {};
    for (const s of enrichedStocks) {
      if (!map[s.sector]) map[s.sector] = { sum: 0, count: 0 };
      map[s.sector].sum += s.pct;
      map[s.sector].count += 1;
    }
    return Object.entries(map)
      .map(([sector, d]) => ({
        sector,
        avgPct: Number((d.sum / d.count).toFixed(2)),
      }))
      .sort((a, b) => b.avgPct - a.avgPct);
  }, [enrichedStocks]);

  const activeList = tab === 'gainers' ? gainers : losers;

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] uppercase tracking-widest text-[#6B6A68] font-medium">
          Simulated Universe
        </span>
        <h1 className="font-display font-light text-3xl sm:text-4xl text-[#181615] tracking-tight mt-0.5">
          Markets &amp; Sectors
        </h1>
      </div>

      {/* Treemap Heatmap */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="arch-card rounded-3xl p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            <Grid className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium text-[#181615]">
              Market Cap Heatmap
            </h2>
          </div>
          <span className="text-xs text-[#6B6A68]">
            Box size = simulated market cap • Color = day change • Click tile to trade
          </span>
        </div>

        <div className="h-72 sm:h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <Treemap
              data={treemapData}
              dataKey="size"
              aspectRatio={4 / 3}
              isAnimationActive={false}
              content={<CustomTreemapNode onSelect={openTradeForTicker} />}
            >
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E7E8EC',
                  borderRadius: '14px',
                  color: '#181615',
                  fontSize: '12px',
                  boxShadow: '0 8px 24px rgba(24,22,21,0.08)',
                }}
                formatter={(_, __, item) => {
                  const p = item?.payload;
                  if (!p) return ['', ''];
                  return [
                    `${formatINR(p.price)} (${formatPercent(p.pct)}) • Cap ${formatCompact(
                      p.size * 1e5,
                    )}`,
                    `${p.name} — ${p.fullName}`,
                  ];
                }}
              />
            </Treemap>
          </ResponsiveContainer>
        </div>
      </motion.section>

      {/* Bottom Row: Gainers/Losers + Sector Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="arch-card rounded-3xl p-5 sm:p-7"
        >
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="font-display text-xl font-medium text-[#181615]">
              Market Leaders
            </h2>

            <div className="inline-flex rounded-full bg-[#F5F6F8] border border-[#E7E8EC] p-1 text-xs">
              <button
                type="button"
                onClick={() => setTab('gainers')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold transition-colors ${
                  tab === 'gainers'
                    ? 'bg-[#E6F7EE] text-[#0F9D58]'
                    : 'text-[#6B6A68] hover:text-[#181615]'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                Gainers
              </button>
              <button
                type="button"
                onClick={() => setTab('losers')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold transition-colors ${
                  tab === 'losers'
                    ? 'bg-[#FDECEF] text-[#E11D48]'
                    : 'text-[#6B6A68] hover:text-[#181615]'
                }`}
              >
                <TrendingDown className="w-3.5 h-3.5" />
                Losers
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#ECEEF2]">
            {activeList.map((stock) => (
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
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F5F6F8] text-[#6B6A68]">
                      {stock.personality}
                    </span>
                  </div>
                  <div className="text-xs text-[#6B6A68] truncate mt-0.5">
                    {stock.name}
                  </div>
                </div>

                <div className="hidden sm:block">
                  <Sparkline
                    data={stock.spark}
                    positive={stock.pct >= 0}
                    width={84}
                    height={26}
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

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="arch-card rounded-3xl p-5 sm:p-7 flex flex-col"
        >
          <div className="flex items-center gap-2 mb-4">
            <BarChart3 className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium text-[#181615]">
              Sector Performance (1D)
            </h2>
          </div>

          <div className="flex-1 min-h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sectorPerf}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 12, bottom: 4 }}
              >
                <CartesianGrid stroke="#ECEEF2" horizontal={false} />
                <XAxis
                  type="number"
                  tick={{ fill: '#6B6A68', fontSize: 11 }}
                  tickFormatter={(v) => `${v}%`}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="sector"
                  width={88}
                  tick={{ fill: '#181615', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <ReferenceLine x={0} stroke="#D5D7DE" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E7E8EC',
                    borderRadius: '14px',
                    color: '#181615',
                    fontSize: '12px',
                    boxShadow: '0 8px 24px rgba(24,22,21,0.08)',
                  }}
                  formatter={(val) => [formatPercent(val), 'Avg Change']}
                />
                <Bar dataKey="avgPct" radius={[8, 8, 8, 8]} isAnimationActive={false}>
                  {sectorPerf.map((entry) => (
                    <Cell
                      key={entry.sector}
                      fill={entry.avgPct >= 0 ? '#0F9D58' : '#E11D48'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      </div>
    </div>
  );
}
