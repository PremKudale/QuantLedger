import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  BrainCircuit,
  ShieldAlert,
  Sliders,
  Sparkles,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChangeBadge } from '../components/ChangeBadge';
import { RiskGauge } from '../components/RiskGauge';
import { STOCK_MAP, STOCKS } from '../data/stocks';
import { trainAndForecastStock } from '../engine/mlPredictor';
import { useMarketStore } from '../store/useMarketStore';
import {
  calcDiversificationScore,
  calcHoldingMetrics,
  calcRiskScore,
  calcSectorAllocation,
  calcWhatIfProjection,
} from '../utils/finance';
import { formatCompact, formatINR, formatPercent } from '../utils/format';

export function Insights() {
  const [marketMovePct, setMarketMovePct] = useState(0);
  const [mlTicker, setMlTicker] = useState('RELIANCE');

  const holdings = useMarketStore((s) => s.holdings);
  const cash = useMarketStore((s) => s.cash);
  const prices = useMarketStore((s) => s.prices);
  const dailyHistory = useMarketStore((s) => s.dailyHistory);
  const prevCloses = useMarketStore((s) => s.prevCloses);

  const mlStock = STOCK_MAP[mlTicker] ?? STOCKS[0];
  const mlLivePrice = prices[mlStock.ticker] ?? mlStock.basePrice;

  const mlForecast = useMemo(() => {
    const series = dailyHistory[mlStock.ticker] ?? [];
    if (series.length < 30) return null;
    return trainAndForecastStock(series, mlLivePrice, { horizon: 14, lambda: 0.8 });
  }, [dailyHistory, mlStock.ticker, mlLivePrice]);

  const risk = useMemo(
    () => calcRiskScore(holdings, prices, STOCK_MAP),
    [holdings, prices],
  );

  const diversificationScore = useMemo(
    () => calcDiversificationScore(holdings, prices, STOCK_MAP),
    [holdings, prices],
  );

  const sectors = useMemo(
    () => calcSectorAllocation(holdings, prices, STOCK_MAP),
    [holdings, prices],
  );

  const { bestPerformer, worstPerformer } = useMemo(() => {
    if (holdings.length === 0) return { bestPerformer: null, worstPerformer: null };
    const evaluated = holdings.map((h) => {
      const price = prices[h.ticker] ?? h.avgBuyPrice;
      const prev = prevCloses[h.ticker] ?? price;
      const m = calcHoldingMetrics(h, price, prev);
      return {
        ticker: h.ticker,
        name: STOCK_MAP[h.ticker]?.name ?? h.ticker,
        pnl: m.unrealizedPnL,
        pnlPct: m.unrealizedPnLPct,
      };
    });
    const sorted = [...evaluated].sort((a, b) => b.pnlPct - a.pnlPct);
    return {
      bestPerformer: sorted[0],
      worstPerformer: sorted[sorted.length - 1],
    };
  }, [holdings, prices, prevCloses]);

  const tenKComparison = useMemo(() => {
    return STOCKS.map((stock) => {
      const series = dailyHistory[stock.ticker] ?? [];
      const startPrice = series[0]?.price ?? stock.basePrice;
      const nowPrice = prices[stock.ticker] ?? stock.basePrice;
      const valueNow = startPrice > 0 ? Math.round((10000 / startPrice) * nowPrice) : 10000;
      return {
        ticker: stock.ticker,
        name: stock.name,
        value: valueNow,
        gainPct: ((valueNow - 10000) / 10000) * 100,
      };
    }).sort((a, b) => b.value - a.value);
  }, [dailyHistory, prices]);

  const whatIf = useMemo(
    () => calcWhatIfProjection(holdings, prices, STOCK_MAP, cash, marketMovePct),
    [holdings, prices, cash, marketMovePct],
  );

  const signalBadgeClass =
    mlForecast?.signal === 'Bullish'
      ? 'bg-[#E6F7EE] text-[#0F9D58] border-[#0F9D58]/25'
      : mlForecast?.signal === 'Bearish'
      ? 'bg-[#FDECEF] text-[#E11D48] border-[#E11D48]/25'
      : 'bg-[#FFF6CC] text-[#181615] border-[#F2E49D]';

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] uppercase tracking-widest text-[#6B6A68] font-medium">
          ML Forecasting &amp; Portfolio Diagnostics
        </span>
        <h1 className="font-display font-light text-3xl sm:text-4xl text-[#181615] tracking-tight mt-0.5">
          Insights &amp; ML Predictions
        </h1>
      </div>

      {/* ML Market Prediction Engine (Ridge Regression) */}
      {mlForecast && (
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="arch-card rounded-3xl p-5 sm:p-7 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-[#FF5400]" aria-hidden="true" />
                <h2 className="font-display text-xl font-medium text-[#181615]">
                  ML 14-Day Return Forecast (Ridge Regression)
                </h2>
              </div>
              <p className="text-xs text-[#6B6A68] mt-1">
                Trained live in-browser using L2-regularized regression over 5 technical features
                with chronological 80/20 walk-forward validation.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="ml-stock-select" className="sr-only">
                Select stock for ML forecast
              </label>
              <select
                id="ml-stock-select"
                value={mlTicker}
                onChange={(e) => setMlTicker(e.target.value)}
                className="px-4 py-2 rounded-full bg-[#F5F6F8] border border-[#E7E8EC] text-xs font-semibold text-[#181615] focus:outline-none focus:border-[#181615]"
              >
                {STOCKS.map((s) => (
                  <option key={s.ticker} value={s.ticker}>
                    {s.ticker} — {s.name}
                  </option>
                ))}
              </select>

              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border ${signalBadgeClass}`}
              >
                ML Signal: {mlForecast.signal} ({formatPercent(mlForecast.predicted5dPct)} 5D)
              </span>
            </div>
          </div>

          {/* Forecast KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-[#FFF6CC] p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#181615]/65">
                Current Price
              </div>
              <div className="mt-1 font-display text-xl font-semibold text-[#181615] tabular-nums">
                {formatINR(mlLivePrice)}
              </div>
            </div>

            <div className="rounded-2xl bg-[#FFE9DB] p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#181615]/65">
                14D ML Projection
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-2">
                <span className="font-display text-xl font-semibold text-[#181615] tabular-nums">
                  {formatINR(mlForecast.projected14dPrice)}
                </span>
                <ChangeBadge pct={mlForecast.projected14dPct} size="xs" />
              </div>
            </div>

            <div className="rounded-2xl bg-[#E0ECFF] p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#181615]/65">
                Test Directional Hit Rate
              </div>
              <div className="mt-1 font-display text-xl font-semibold text-[#181615] tabular-nums">
                {mlForecast.directionalAccuracyPct}%
              </div>
              <div className="text-[11px] text-[#181615]/65 mt-0.5 tabular-nums">
                {mlForecast.trainCount} train / {mlForecast.testCount} test windows
              </div>
            </div>

            <div className="rounded-2xl bg-[#F7EBF3] p-4">
              <div className="text-[11px] uppercase tracking-wider text-[#181615]/65">
                Out-of-Sample RMSE &amp; RSI
              </div>
              <div className="mt-1 font-display text-xl font-semibold text-[#181615] tabular-nums">
                {mlForecast.rmsePct}% RMSE
              </div>
              <div className="text-[11px] text-[#181615]/65 mt-0.5 tabular-nums">
                RSI-14: {mlForecast.rsi14}
              </div>
            </div>
          </div>

          {/* Chart + Feature Attribution */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={mlForecast.chartSeries}
                  margin={{ top: 10, right: 12, left: 6, bottom: 0 }}
                >
                  <CartesianGrid stroke="#ECEEF2" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: '#6B6A68', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    minTickGap={22}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    tick={{ fill: '#6B6A68', fontSize: 11 }}
                    tickFormatter={(v) => `₹${Math.round(v)}`}
                    axisLine={false}
                    tickLine={false}
                    width={64}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      borderColor: '#E7E8EC',
                      borderRadius: '14px',
                      color: '#181615',
                      fontSize: '12px',
                      boxShadow: '0 8px 24px rgba(24,22,21,0.08)',
                    }}
                    formatter={(val, name) => {
                      if (val == null) return [null, null];
                      const labels = {
                        actual: 'Historical Price',
                        predicted: 'ML Forecast',
                        upper: 'Upper 1σ Band',
                        lower: 'Lower 1σ Band',
                      };
                      return [formatINR(val), labels[name] ?? name];
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="upper"
                    stroke="none"
                    fill="#FF5400"
                    fillOpacity={0.12}
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="lower"
                    stroke="none"
                    fill="#FFFFFF"
                    fillOpacity={1}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    stroke="#181615"
                    strokeWidth={2.2}
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="predicted"
                    stroke="#FF5400"
                    strokeWidth={2.4}
                    strokeDasharray="6 4"
                    dot={false}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>

            {/* Feature Impact Breakdown */}
            <div className="lg:col-span-4 rounded-2xl bg-[#F5F6F8] p-4 sm:p-5 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#181615]">
                Model Feature Attribution
              </div>
              <p className="text-[11px] text-[#6B6A68]">
                Contribution of each technical indicator to the 5-day predicted return:
              </p>
              <div className="space-y-2.5 pt-1">
                {mlForecast.featureImpacts.map((f) => {
                  const pos = f.contributionPct >= 0;
                  return (
                    <div key={f.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#181615] font-medium">{f.name}</span>
                        <span
                          className={`tabular-nums font-semibold ${
                            pos ? 'text-[#0F9D58]' : 'text-[#E11D48]'
                          }`}
                        >
                          {pos ? '+' : ''}
                          {f.contributionPct.toFixed(2)}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#E7E8EC] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pos ? 'bg-[#0F9D58]' : 'bg-[#E11D48]'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(8, Math.abs(f.contributionPct) * 28))}%`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.section>
      )}

      {/* Top Row: Risk Meter + Best/Worst + Diversification */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="arch-card rounded-3xl p-5 sm:p-7"
        >
          <div className="flex items-center gap-2 mb-3">
            <ShieldAlert className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium text-[#181615]">
              Portfolio Risk Meter
            </h2>
          </div>
          <RiskGauge
            score={risk.score}
            label={risk.label}
            volatilityPct={risk.volatilityPct}
            concentrationPct={risk.concentrationPct}
          />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="arch-card rounded-3xl p-5 sm:p-7 flex flex-col justify-between gap-4"
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
                <h2 className="font-display text-xl font-medium text-[#181615]">
                  Diversification
                </h2>
              </div>
              <span className="font-display text-xl font-semibold text-[#FF5400] tabular-nums">
                {diversificationScore}/100
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#ECEEF2] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#4B93CA] via-[#FF5400] to-[#0F9D58] transition-all duration-500"
                style={{ width: `${diversificationScore}%` }}
              />
            </div>
            <p className="text-xs text-[#6B6A68] mt-2">
              Based on position evenness and {sectors.length} sector exposures.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#E6F7EE] p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#0F9D58] font-semibold">
                <TrendingUp className="w-3.5 h-3.5" />
                Best Performer
              </div>
              {bestPerformer ? (
                <>
                  <div className="mt-1.5 font-display font-semibold text-base text-[#181615]">
                    {bestPerformer.ticker}
                  </div>
                  <div className="text-xs text-[#6B6A68] truncate">{bestPerformer.name}</div>
                  <div className="mt-1">
                    <ChangeBadge amount={bestPerformer.pnl} pct={bestPerformer.pnlPct} size="xs" />
                  </div>
                </>
              ) : (
                <div className="text-xs text-[#6B6A68] mt-2">No holdings</div>
              )}
            </div>

            <div className="rounded-2xl bg-[#FDECEF] p-4">
              <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-[#E11D48] font-semibold">
                <TrendingDown className="w-3.5 h-3.5" />
                Worst Performer
              </div>
              {worstPerformer ? (
                <>
                  <div className="mt-1.5 font-display font-semibold text-base text-[#181615]">
                    {worstPerformer.ticker}
                  </div>
                  <div className="text-xs text-[#6B6A68] truncate">{worstPerformer.name}</div>
                  <div className="mt-1">
                    <ChangeBadge amount={worstPerformer.pnl} pct={worstPerformer.pnlPct} size="xs" />
                  </div>
                </>
              ) : (
                <div className="text-xs text-[#6B6A68] mt-2">No holdings</div>
              )}
            </div>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="arch-card rounded-3xl p-5 sm:p-7"
        >
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium text-[#181615]">
              Sector Exposure
            </h2>
          </div>

          {sectors.length === 0 ? (
            <p className="text-xs text-[#6B6A68]">No sector exposure yet.</p>
          ) : (
            <div className="space-y-3">
              {sectors.map((sec) => (
                <div key={sec.sector}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-[#181615] font-medium">{sec.sector}</span>
                    <span className="text-[#6B6A68] tabular-nums">
                      {formatCompact(sec.value)} ({sec.weight.toFixed(1)}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[#ECEEF2] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#4B93CA]"
                      style={{ width: `${Math.min(100, sec.weight)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.section>
      </div>

      {/* What-If Market Shock Simulator */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18 }}
        className="rounded-3xl bg-[#E0ECFF] p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#FF5400]" aria-hidden="true" />
              <h2 className="font-display text-xl font-medium text-[#181615]">
                What-If Market Scenario
              </h2>
            </div>
            <p className="text-xs text-[#181615]/75 mt-0.5">
              Drag to simulate a broad market move (-20% to +20%) weighted by each stock&apos;s beta
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`font-display text-2xl font-semibold tabular-nums ${
                marketMovePct > 0
                  ? 'text-[#0F9D58]'
                  : marketMovePct < 0
                  ? 'text-[#E11D48]'
                  : 'text-[#181615]'
              }`}
            >
              {marketMovePct > 0 ? `+${marketMovePct}%` : `${marketMovePct}%`}
            </span>
            {marketMovePct !== 0 && (
              <button
                type="button"
                onClick={() => setMarketMovePct(0)}
                className="text-xs px-3 py-1 rounded-full bg-white text-[#181615] font-medium"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        <input
          type="range"
          min="-20"
          max="20"
          step="1"
          value={marketMovePct}
          onChange={(e) => setMarketMovePct(Number(e.target.value))}
          aria-label="Simulated market move percentage"
          className="w-full accent-[#FF5400] cursor-pointer"
        />

        <div className="flex justify-between text-[11px] text-[#181615]/65 mt-1 tabular-nums">
          <span>-20% Crash</span>
          <span>0% Baseline</span>
          <span>+20% Rally</span>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-white p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#6B6A68]">
              Current Portfolio
            </div>
            <div className="mt-1 font-display text-xl font-semibold text-[#181615] tabular-nums">
              {formatINR(whatIf.currentTotalValue)}
            </div>
          </div>
          <div className="rounded-2xl bg-[#FF5400] text-white p-4">
            <div className="text-[11px] uppercase tracking-wider text-white/85">
              Projected Portfolio
            </div>
            <div className="mt-1 font-display text-xl font-semibold tabular-nums">
              {formatINR(whatIf.projectedTotalValue)}
            </div>
          </div>
          <div className="rounded-2xl bg-white p-4">
            <div className="text-[11px] uppercase tracking-wider text-[#6B6A68]">
              Projected Impact
            </div>
            <div className="mt-1.5">
              <ChangeBadge
                amount={whatIf.valueDelta}
                pct={whatIf.pctDelta}
                size="md"
              />
            </div>
          </div>
        </div>
      </motion.section>

      {/* ₹10,000 Invested 1 Year Ago Comparison Chart */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.22 }}
        className="arch-card rounded-3xl p-5 sm:p-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-xl font-medium text-[#181615]">
              If You Had Invested ₹10,000 in Each Stock a Year Ago
            </h2>
            <p className="text-xs text-[#6B6A68] mt-0.5">
              Simulated 1Y outcome per company compared to ₹10,000 initial capital
            </p>
          </div>
          <span className="text-xs px-3 py-1 rounded-full bg-[#FFF6CC] border border-[#F2E49D] text-[#181615] font-medium">
            Dashed line = ₹10,000 cost
          </span>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={tenKComparison}
              margin={{ top: 12, right: 12, left: 6, bottom: 0 }}
            >
              <CartesianGrid stroke="#ECEEF2" vertical={false} />
              <XAxis
                dataKey="ticker"
                tick={{ fill: '#181615', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                interval={0}
                angle={-15}
                textAnchor="end"
                height={42}
              />
              <YAxis
                tick={{ fill: '#6B6A68', fontSize: 11 }}
                tickFormatter={(v) => formatCompact(v)}
                axisLine={false}
                tickLine={false}
                width={64}
              />
              <ReferenceLine y={10000} stroke="#FF5400" strokeDasharray="5 5" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#E7E8EC',
                  borderRadius: '14px',
                  color: '#181615',
                  fontSize: '12px',
                  boxShadow: '0 8px 24px rgba(24,22,21,0.08)',
                }}
                formatter={(val, _, item) => [
                  `${formatINR(val, { decimals: 0 })} (${formatPercent(
                    item?.payload?.gainPct ?? 0,
                  )})`,
                  item?.payload?.name ?? 'Value',
                ]}
              />
              <Bar dataKey="value" radius={[10, 10, 0, 0]} isAnimationActive={false}>
                {tenKComparison.map((entry) => (
                  <Cell
                    key={entry.ticker}
                    fill={entry.value >= 10000 ? '#0F9D58' : '#E11D48'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.section>
    </div>
  );
}
