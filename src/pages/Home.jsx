import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { ChangeBadge } from '../components/ChangeBadge';
import { GeometricGlyph } from '../components/GeometricGlyph';
import { PriceDisplay } from '../components/PriceDisplay';
import { TickerTape } from '../components/TickerTape';
import { STOCK_MAP, STOCKS } from '../data/stocks';
import { computeFolioIndexValue } from '../engine/market';
import { useMarketStore } from '../store/useMarketStore';
import { calcPortfolioMetrics } from '../utils/finance';
import { formatCompact, formatINR, formatNumberIN } from '../utils/format';

const JOURNEY_STEPS = [
  {
    id: 'watch',
    title: 'Planning & watchlist curation',
    desc: 'Start by screening all 12 fictional equities, arranging your custom watchlist order, and tracking real-time 1.5s random-walk price ticks.',
    cta: 'Open Watchlist',
    page: 'watchlist',
    accent: '#0F9D58',
  },
  {
    id: 'trade',
    title: 'Virtual execution & allocation',
    desc: 'Deploy ₹10,00,000 in virtual cash across sectors with zero real-money risk, instant holding updates, and full paper order validation.',
    cta: 'Open Paper Trade',
    page: 'trade',
    accent: '#FF5400',
  },
  {
    id: 'insights',
    title: 'Risk stress-testing & review',
    desc: 'Measure portfolio concentration, inspect beta-weighted -20% to +20% market scenarios, and compare 1-year hypothetical returns.',
    cta: 'Explore Insights',
    page: 'insights',
    accent: '#4B93CA',
  },
];

const SPOTLIGHT_TICKERS = ['TCS', 'RELIANCE', 'TATAMOTORS'];

export function Home() {
  const [activeJourney, setActiveJourney] = useState(0);
  const [spotlightTicker, setSpotlightTicker] = useState('TCS');

  const prices = useMarketStore((s) => s.prices);
  const prevCloses = useMarketStore((s) => s.prevCloses);
  const flashes = useMarketStore((s) => s.flashes);
  const dailyHistory = useMarketStore((s) => s.dailyHistory);
  const holdings = useMarketStore((s) => s.holdings);
  const cash = useMarketStore((s) => s.cash);
  const indexMultiplier = useMarketStore((s) => s.indexMultiplier);
  const setActivePage = useMarketStore((s) => s.setActivePage);
  const openTradeForTicker = useMarketStore((s) => s.openTradeForTicker);

  const portfolioMetrics = useMemo(
    () => calcPortfolioMetrics(holdings, prices, prevCloses, cash),
    [holdings, prices, prevCloses, cash],
  );

  const folioIndexNow = useMemo(
    () => computeFolioIndexValue(STOCKS, prices, indexMultiplier),
    [prices, indexMultiplier],
  );
  const folioIndexPrev = useMemo(
    () => computeFolioIndexValue(STOCKS, prevCloses, indexMultiplier),
    [prevCloses, indexMultiplier],
  );
  const folioIndexPct =
    folioIndexPrev > 0 ? ((folioIndexNow - folioIndexPrev) / folioIndexPrev) * 100 : 0;

  const spotlightStock = STOCK_MAP[spotlightTicker] ?? STOCKS[0];
  const spotPrice = prices[spotlightStock.ticker] ?? spotlightStock.basePrice;
  const spotPrev = prevCloses[spotlightStock.ticker] ?? spotPrice;
  const spotPct = spotPrev > 0 ? ((spotPrice - spotPrev) / spotPrev) * 100 : 0;

  const spot1YRange = useMemo(() => {
    const series = dailyHistory[spotlightStock.ticker] ?? [];
    if (series.length === 0) return { low: spotPrice, high: spotPrice };
    const vals = series.map((d) => d.price);
    return {
      low: Math.min(...vals),
      high: Math.max(...vals),
    };
  }, [dailyHistory, spotlightStock.ticker, spotPrice]);

  return (
    <div className="space-y-16 sm:space-y-24 pb-8">
      {/* Live Ticker Strip */}
      <TickerTape />

      {/* 1. HERO BANNER (Inspired by Image 6: Sky + Terracotta Architecture + White Notches) */}
      <section aria-label="Hero showcase">
        <div className="relative rounded-[32px] overflow-hidden bg-gradient-to-b from-[#4B93CA] via-[#6DAAD8] to-[#98C2DF] min-h-[460px] sm:min-h-[540px] flex flex-col justify-between">
          {/* Architectural white notch cutouts */}
          <div className="pointer-events-none absolute top-0 left-6 sm:left-14 w-24 sm:w-40 h-7 sm:h-10 bg-white rounded-b-3xl z-20" />
          <div className="pointer-events-none absolute top-0 left-[44%] w-12 sm:w-20 h-9 sm:h-12 bg-white rounded-b-3xl z-20" />
          <div className="pointer-events-none absolute top-0 right-4 sm:right-12 w-16 sm:w-24 h-12 sm:h-16 bg-white rounded-bl-3xl z-20" />
          <div className="pointer-events-none absolute bottom-0 left-0 w-36 sm:w-64 h-12 sm:h-16 bg-white rounded-tr-3xl z-20" />
          <div className="pointer-events-none absolute bottom-0 left-[52%] w-12 sm:w-16 h-10 sm:h-14 bg-white rounded-t-2xl z-20" />
          <div className="pointer-events-none absolute bottom-0 right-0 w-16 sm:w-24 h-12 sm:h-16 bg-white rounded-tl-3xl z-20" />

          {/* Hero Copy */}
          <div className="relative z-10 pt-20 sm:pt-24 px-6 sm:px-12 text-center max-w-4xl mx-auto">
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="font-display font-light uppercase tracking-tight text-white text-3xl sm:text-5xl md:text-6xl leading-[1.08]"
            >
              INVEST IN PORTFOLIOS THAT MATTER
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.1 }}
              className="mt-7 flex flex-wrap items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={() => setActivePage('dashboard')}
                className="px-6 py-2.5 rounded-full border border-white/75 text-white text-sm font-medium hover:bg-white/15 transition-colors"
              >
                Explore Dashboard
              </button>
              <button
                type="button"
                onClick={() => setActivePage('trade')}
                className="px-6 py-2.5 rounded-full bg-white text-[#181615] text-sm font-semibold hover:bg-[#FFF6CC] transition-colors shadow-card"
              >
                Paper Trade
              </button>
            </motion.div>
          </div>

          {/* Architectural Copper-Terracotta Facade SVG Illustration */}
          <div className="relative z-10 mt-8 px-4 sm:px-10">
            <svg
              viewBox="0 0 1200 210"
              className="w-full h-36 sm:h-48 object-cover"
              preserveAspectRatio="xMidYMax slice"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="facadeCopper" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#D67C2B" />
                  <stop offset="55%" stopColor="#A54416" />
                  <stop offset="100%" stopColor="#5D240B" />
                </linearGradient>
                <linearGradient id="glassSky" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2A5885" />
                  <stop offset="100%" stopColor="#8BBBE0" />
                </linearGradient>
              </defs>
              <rect x="60" y="20" width="1080" height="190" rx="8" fill="url(#glassSky)" />
              {/* Vertical copper fins */}
              {[90, 210, 340, 470, 600, 730, 860, 990, 1090].map((x, idx) => (
                <rect
                  key={x}
                  x={x}
                  y={10}
                  width={idx % 2 === 0 ? 48 : 36}
                  height={200}
                  fill="url(#facadeCopper)"
                />
              ))}
              {/* Horizontal wave ribbons */}
              <path
                d="M60 95 Q 240 65, 420 95 T 780 95 T 1140 95 L 1140 122 Q 960 92, 780 122 T 420 122 T 60 122 Z"
                fill="#C45A1E"
              />
              <rect x="60" y="18" width="1080" height="36" fill="#C98A36" opacity="0.88" />
            </svg>

            {/* Live Folio Pill tucked cleanly above bottom notch */}
            <div className="hidden md:flex absolute bottom-5 right-28 bg-white/92 backdrop-blur-md rounded-2xl px-4 py-2.5 border border-white shadow-elevated items-center gap-4">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#6B6A68]">
                  Paper Portfolio
                </div>
                <div className="font-display font-semibold text-sm text-[#181615] tabular-nums">
                  {formatCompact(portfolioMetrics.totalPortfolioValue)}
                </div>
              </div>
              <div className="h-6 w-px bg-[#E7E8EC]" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-[#6B6A68]">
                  FOLIO 50
                </div>
                <div className="flex items-center gap-1.5 font-display font-semibold text-sm text-[#181615] tabular-nums">
                  <span>{formatNumberIN(folioIndexNow, 0)}</span>
                  <ChangeBadge pct={folioIndexPct} size="xs" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. EDITORIAL STATEMENT + WOVEN TERRACOTTA CUTOUT CARD (Inspired by Image 5) */}
      <section className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7">
            <h2 className="font-display font-light uppercase text-3xl sm:text-5xl tracking-tight text-[#181615] leading-[1.08]">
              WE MODEL TOMORROW&apos;S PORTFOLIOS TODAY
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="text-sm sm:text-base text-[#6B6A68] leading-relaxed">
              QuantLedger combines live simulated blue-chip market telemetry with an in-browser
              Ridge Regression ML forecasting engine—letting you test NSE strategies across 12
              leading companies with ₹10,00,000 in virtual capital.
            </p>
          </div>
        </div>

        <div className="relative rounded-[32px] overflow-hidden bg-gradient-to-br from-[#6BA8D8] via-[#4A8AC2] to-[#B8531E] h-72 sm:h-96">
          {/* Organic white cutout notches matching Image 5 */}
          <div className="pointer-events-none absolute top-0 left-[34%] w-10 h-14 bg-white rounded-b-full z-20" />
          <div className="pointer-events-none absolute bottom-12 left-0 w-10 h-10 bg-white rounded-r-full z-20" />
          <div className="pointer-events-none absolute bottom-12 right-0 w-10 h-10 bg-white rounded-l-full z-20" />

          {/* Abstract sculptural architectural ribbons */}
          <svg
            viewBox="0 0 1200 420"
            className="w-full h-full object-cover"
            preserveAspectRatio="xMidYMid slice"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="ribbonWarm" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#E07529" />
                <stop offset="50%" stopColor="#B84B16" />
                <stop offset="100%" stopColor="#4A1B08" />
              </linearGradient>
            </defs>
            <rect width="1200" height="420" fill="#5D9FD3" />
            <path
              d="M320 420 C 370 250, 480 120, 620 0 L 1200 0 L 1200 420 Z"
              fill="url(#ribbonWarm)"
            />
            {[0, 1, 2, 3, 4].map((i) => (
              <path
                key={i}
                d={`M ${360 + i * 155} 420 Q ${450 + i * 145} 210, ${590 + i * 130} 0`}
                stroke="#1E2B48"
                strokeOpacity="0.28"
                strokeWidth="22"
                fill="none"
              />
            ))}
            <rect x="660" y="90" width="110" height="145" rx="8" fill="#1F4A73" opacity="0.72" />
            <rect x="820" y="130" width="125" height="165" rx="8" fill="#173859" opacity="0.78" />
          </svg>

          {/* Floating frosted glass callout card (Image 5) */}
          <div className="absolute left-6 sm:left-16 bottom-8 sm:bottom-12 z-20 max-w-xs rounded-2xl bg-white/85 backdrop-blur-md border border-white p-4 shadow-elevated">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display font-semibold text-sm text-[#181615]">
                RELIANCE, TCS &amp; FOLIO 50
              </span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF5400]" />
            </div>
            <p className="text-xs text-[#6B6A68] mt-1">
              Live cap-weighted index &amp; heatmap tracking across 12 Indian blue-chip stocks.
            </p>
            <button
              type="button"
              onClick={() => setActivePage('markets')}
              className="mt-3 w-full flex items-center justify-between px-3.5 py-2 rounded-full bg-white text-[#181615] text-xs font-semibold border border-[#E7E8EC] hover:border-[#181615] transition-colors"
            >
              <span>View Markets</span>
              <span className="w-5 h-5 rounded-full bg-[#181615] text-white flex items-center justify-center">
                <ArrowUpRight className="w-3 h-3" />
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. FOUR PASTEL PILLAR CARDS (Inspired by Image 1) */}
      <section className="space-y-10">
        <div className="text-center max-w-xl mx-auto">
          <h2 className="font-display font-light text-3xl sm:text-5xl tracking-tight text-[#181615] leading-[1.12]">
            Where clarity meets opportunity
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              title: 'ML price forecasting',
              desc: 'L2 Ridge Regression trains live on 5 technical indicators with walk-forward test validation.',
              bg: 'bg-[#FFF6CC]',
              glyph: 'grid',
              page: 'insights',
            },
            {
              title: 'Smart paper desk',
              desc: 'Deploy ₹10,00,000 virtual cash across Reliance, TCS, HDFC Bank, and 9 more blue-chips.',
              bg: 'bg-[#E0ECFF]',
              glyph: 'radial',
              page: 'trade',
            },
            {
              title: 'Portfolio risk tools',
              desc: 'Stress-test beta-weighted market shocks from -20% to +20% and monitor risk concentration.',
              bg: 'bg-[#FFE9DB]',
              glyph: 'serpentine',
              page: 'insights',
            },
            {
              title: 'Transparent simulation',
              desc: 'Local GBM price engine, clear simulated-data badges, and tabular numerals throughout.',
              bg: 'bg-[#F7EBF3]',
              glyph: 'diamond',
              page: 'portfolio',
            },
          ].map((card) => (
            <button
              key={card.title}
              type="button"
              onClick={() => setActivePage(card.page)}
              className={`${card.bg} rounded-3xl p-7 text-left flex flex-col justify-between min-h-[290px] transition-transform hover:-translate-y-1`}
            >
              <GeometricGlyph variant={card.glyph} className="w-10 h-10 text-[#181615]" />
              <div className="mt-10">
                <h3 className="font-display text-xl font-normal text-[#181615]">
                  {card.title}
                </h3>
                <p className="mt-2.5 text-xs sm:text-sm text-[#181615]/70 leading-relaxed">
                  {card.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4. ASYMMETRIC ARCHITECTURAL BENTO (Inspired by Image 2) */}
      <section className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center pr-2">
            <h2 className="font-display font-light text-3xl sm:text-5xl tracking-tight text-[#181615] leading-[1.1]">
              Reimagining paper trading with purpose
            </h2>
            <p className="mt-4 text-sm text-[#6B6A68] leading-relaxed max-w-md">
              QuantLedger pairs serene architectural spacing with live market simulation—making
              portfolio weights, sector shifts, and drawdown risks effortless to read.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <button
              type="button"
              onClick={() => setActivePage('dashboard')}
              className="bg-[#FFF6CC] rounded-3xl p-6 text-left flex flex-col justify-between min-h-[210px] hover:-translate-y-0.5 transition-transform"
            >
              <GeometricGlyph variant="radial" className="w-7 h-7 text-[#181615]" />
              <div>
                <h3 className="font-display text-xl font-normal text-[#181615]">
                  Live telemetry
                </h3>
                <p className="mt-1.5 text-xs text-[#181615]/70">
                  1.5s random-walk ticks with 1x, 2x, and 5x playback speeds.
                </p>
              </div>
            </button>

            {/* Sculptural architectural cutout tile */}
            <div className="hidden sm:block rounded-3xl bg-[#F5F6F8] p-6 relative overflow-hidden">
              <div className="absolute -bottom-6 -right-6 w-48 h-48 rounded-tl-[72px] bg-white" />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* 4-quadrant sculptural gray tile (Image 2 bottom-left) */}
          <div className="hidden lg:grid grid-cols-2 gap-2.5 min-h-[210px]">
            <div className="rounded-2xl bg-[#F5F6F8]" />
            <div className="rounded-2xl rounded-tr-[48px] bg-[#F5F6F8]" />
            <div className="rounded-2xl bg-[#F5F6F8]" />
            <div className="rounded-2xl bg-[#F5F6F8]" />
          </div>

          <button
            type="button"
            onClick={() => setActivePage('markets')}
            className="bg-[#E0ECFF] rounded-3xl p-6 text-left flex flex-col justify-between min-h-[210px] hover:-translate-y-0.5 transition-transform"
          >
            <GeometricGlyph variant="grid" className="w-7 h-7 text-[#181615]" />
            <div>
              <h3 className="font-display text-xl font-normal text-[#181615]">
                Sector heatmaps
              </h3>
              <p className="mt-1.5 text-xs text-[#181615]/70">
                Market-cap treemaps and gainers/losers rankings updated live.
              </p>
            </div>
          </button>

          {/* Sculptural wave tile */}
          <div className="hidden lg:flex rounded-3xl bg-[#F5F6F8] items-end p-5 overflow-hidden">
            <svg viewBox="0 0 200 100" className="w-full h-24 text-white" aria-hidden="true">
              <path
                d="M0 30 Q 45 95, 95 45 T 200 20 L 200 0 L 0 0 Z"
                fill="currentColor"
              />
            </svg>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('watchlist')}
            className="bg-[#FFE9DB] rounded-3xl p-6 text-left flex flex-col justify-between min-h-[210px] hover:-translate-y-0.5 transition-transform"
          >
            <GeometricGlyph variant="serpentine" className="w-7 h-7 text-[#181615]" />
            <div>
              <h3 className="font-display text-xl font-normal text-[#181615]">
                Curated watchlists
              </h3>
              <p className="mt-1.5 text-xs text-[#181615]/70">
                Autocomplete ticker search, favorites filter, and drag-to-reorder cards.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* 5. THE JOURNEY OF A PAPER TRADE — VERTICAL OPEN ACCORDION (Inspired by Image 3) */}
      <section className="space-y-8">
        <h2 className="font-display font-light text-3xl sm:text-5xl text-center tracking-tight text-[#181615]">
          The journey of a paper trade
        </h2>

        <div className="flex flex-col lg:flex-row gap-4">
          {JOURNEY_STEPS.map((step, idx) => {
            const isOpen = activeJourney === idx;
            if (isOpen) {
              return (
                <motion.div
                  key={step.id}
                  layout
                  className="flex-1 rounded-3xl bg-[#F5F6F8] p-6 sm:p-10 flex flex-col justify-between min-h-[360px]"
                >
                  <div className="max-w-lg mx-auto text-center">
                    <h3 className="font-display text-xl sm:text-2xl font-normal text-[#181615]">
                      {step.title}
                    </h3>
                    <p className="mt-2.5 text-xs sm:text-sm text-[#6B6A68] leading-relaxed">
                      {step.desc}
                    </p>
                  </div>

                  {/* Clean isometric architectural diagram */}
                  <div className="my-6 flex justify-center">
                    <svg viewBox="0 0 280 150" className="w-64 h-36" aria-hidden="true">
                      <polygon
                        points="140,22 250,76 140,130 30,76"
                        fill="#E5ECE6"
                        stroke="#C8D6CA"
                        strokeWidth="1.5"
                      />
                      <polygon
                        points="30,76 140,130 140,144 30,90"
                        fill="#B4C7B7"
                      />
                      <polygon
                        points="250,76 140,130 140,144 250,90"
                        fill="#8FA893"
                      />
                      <polygon
                        points="140,42 195,69 140,96 85,69"
                        fill={step.accent}
                        opacity="0.22"
                      />
                      <polygon
                        points="115,48 165,48 165,78 115,78"
                        fill="#FFFFFF"
                        stroke="#181615"
                        strokeWidth="1.4"
                      />
                      <circle cx="140" cy="63" r="8" fill={step.accent} />
                    </svg>
                  </div>

                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => setActivePage(step.page)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#181615] text-white text-xs font-semibold hover:bg-[#FF5400] transition-colors"
                    >
                      <span>{step.cta}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </motion.div>
              );
            }

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setActiveJourney(idx)}
                aria-label={`Open step: ${step.title}`}
                className="lg:w-20 rounded-3xl bg-[#F5F6F8] hover:bg-[#ECEEF2] transition-colors p-4 lg:py-8 flex lg:flex-col items-center justify-center gap-2 text-[#181615]"
              >
                <span className="hidden lg:flex flex-col items-center text-sm tracking-[0.25em] font-light">
                  <span>O</span>
                  <span>P</span>
                  <span>E</span>
                  <span>N</span>
                </span>
                <span className="lg:hidden text-xs font-medium tracking-widest uppercase">
                  OPEN — {step.title}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 6. FEATURED FICTIONAL EQUITY SPOTLIGHT (Inspired by Image 4: ZENITH PLAZA) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs uppercase tracking-widest text-[#6B6A68] font-medium">
            Featured Blue-Chip Equities
          </span>
          <div className="inline-flex rounded-full bg-[#F5F6F8] p-1 border border-[#E7E8EC]">
            {SPOTLIGHT_TICKERS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSpotlightTicker(t)}
                className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                  spotlightTicker === t
                    ? 'bg-[#181615] text-white'
                    : 'text-[#6B6A68] hover:text-[#181615]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[32px] bg-[#E0ECFF] p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Title + Architectural Silhouette */}
          <div className="lg:col-span-6 space-y-4">
            <h2 className="font-display font-light uppercase text-4xl sm:text-5xl tracking-tight text-[#181615] leading-[1.02]">
              {spotlightStock.name}
            </h2>
            <p className="text-xs sm:text-sm text-[#181615]/75">
              {spotlightStock.sector} / {spotlightStock.personality} / NSE Benchmark Equity
            </p>
            <p className="text-sm text-[#181615]/75 max-w-md">
              {spotlightStock.description}
            </p>

            {/* Minimal geometric architectural emblem */}
            <div className="pt-2">
              <svg viewBox="0 0 260 110" className="w-60 h-24" aria-hidden="true">
                <rect x="12" y="25" width="44" height="85" rx="6" fill="#FFFFFF" />
                <rect x="64" y="8" width="58" height="102" rx="6" fill="#181615" />
                <rect x="130" y="38" width="46" height="72" rx="6" fill="#FF5400" />
                <rect x="184" y="54" width="44" height="56" rx="6" fill="#FFFFFF" />
              </svg>
            </div>
          </div>

          {/* Right Spec Card (Matching Image 4 URBAN CREST card) */}
          <div className="lg:col-span-6 space-y-3">
            <div className="flex flex-wrap gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-white text-xs font-semibold text-[#181615]">
                {spotlightStock.ticker}
              </span>
              <span className="px-3.5 py-1.5 rounded-full bg-[#D0E1FC] text-xs font-medium text-[#181615]">
                Simulated Benchmark Constituent
              </span>
            </div>

            <div className="rounded-3xl bg-white p-6 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-display text-xl font-medium text-[#181615]">
                    {spotlightStock.ticker}™
                  </div>
                  <div className="text-xs text-[#6B6A68] mt-0.5">
                    Beta {spotlightStock.beta.toFixed(2)} / Annual Vol{' '}
                    {(spotlightStock.sigma * 100).toFixed(0)}% / Cap{' '}
                    {formatCompact(spotPrice * spotlightStock.sharesCr * 1e5)}
                  </div>
                </div>
                <ChangeBadge pct={spotPct} pill />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                {/* Burnt Orange Price Box (Image 4 signature) */}
                <div className="sm:col-span-7 rounded-2xl bg-[#FF5400] text-white p-4">
                  <div className="text-[11px] font-medium text-white/85">
                    Live Simulated Price
                  </div>
                  <div className="mt-1 font-display text-2xl font-semibold tabular-nums">
                    <PriceDisplay
                      value={spotPrice}
                      flash={flashes[spotlightStock.ticker]}
                      className="!text-white !bg-transparent !px-0 !mx-0"
                    />
                  </div>
                </div>

                <div className="sm:col-span-5 rounded-2xl bg-[#F5F6F8] p-4">
                  <div className="text-[11px] font-medium text-[#6B6A68]">
                    1Y Simulated Range
                  </div>
                  <div className="mt-1 font-display text-sm font-semibold text-[#181615] tabular-nums">
                    {formatINR(spot1YRange.low, { decimals: 0 })} —{' '}
                    {formatINR(spot1YRange.high, { decimals: 0 })}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#F5F6F8] p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-medium text-[#6B6A68]">Status</div>
                  <div className="text-sm font-medium text-[#181615]">
                    Available for Paper Trading
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => openTradeForTicker(spotlightStock.ticker)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#181615] text-white text-xs font-semibold hover:bg-[#FF5400] transition-colors"
                >
                  <span>Trade {spotlightStock.ticker}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
