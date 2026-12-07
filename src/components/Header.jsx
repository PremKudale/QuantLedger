import React, { useState } from 'react';
import { Info, Pause, Play, Radio } from 'lucide-react';
import { useMarketStore } from '../store/useMarketStore';

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'watchlist', label: 'Watchlist' },
  { id: 'markets', label: 'Markets' },
  { id: 'trade', label: 'Trade' },
  { id: 'insights', label: 'Insights' },
];

function formatClock(totalMinutes) {
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, '0');
  const mm = String(totalMinutes % 60).padStart(2, '0');
  return `${hh}:${mm} IST`;
}

export function Header() {
  const activePage = useMarketStore((s) => s.activePage);
  const setActivePage = useMarketStore((s) => s.setActivePage);
  const marketOpen = useMarketStore((s) => s.marketOpen);
  const simMinutes = useMarketStore((s) => s.simMinutes);
  const isPlaying = useMarketStore((s) => s.isPlaying);
  const speed = useMarketStore((s) => s.speed);
  const toggleMarketOpen = useMarketStore((s) => s.toggleMarketOpen);
  const togglePlay = useMarketStore((s) => s.togglePlay);
  const setSpeed = useMarketStore((s) => s.setSpeed);

  const [tooltipOpen, setTooltipOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#eceef2]">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Editorial Text Links on Desktop, Brand Mark on Mobile */}
        <div className="flex items-center gap-6 min-w-0">
          <button
            type="button"
            onClick={() => setActivePage('home')}
            className="lg:hidden flex items-center gap-2 text-[#181615]"
            aria-label="QuantLedger Home"
          >
            <svg viewBox="0 0 28 28" className="w-7 h-7" fill="none" aria-hidden="true">
              <path
                d="M4 5H13L15.5 14L18 5H24L18.5 23H11.5L4 5Z"
                fill="#181615"
              />
              <circle cx="22.5" cy="20.5" r="2.5" fill="#FF5400" />
            </svg>
            <span className="font-display font-semibold text-base tracking-tight">
              QuantLedger
            </span>
          </button>

          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                    active
                      ? 'bg-[#181615] text-white font-medium'
                      : 'text-[#181615]/75 hover:text-[#181615] hover:bg-[#F5F6F8] font-normal'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Center Monogram Mark (Desktop) */}
        <button
          type="button"
          onClick={() => setActivePage('home')}
          aria-label="Go to QuantLedger Home"
          className="hidden xl:flex items-center gap-2 group"
        >
          <svg
            viewBox="0 0 28 28"
            className="w-7 h-7 transition-transform group-hover:scale-105"
            fill="none"
            aria-hidden="true"
          >
            <path d="M4 5H13L15.5 14L18 5H24L18.5 23H11.5L4 5Z" fill="#181615" />
            <circle cx="22.5" cy="20.5" r="2.5" fill="#FF5400" />
          </svg>
        </button>

        {/* Right: Market Controls + Persistent SIMULATED DATA badge */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Market Open / Closed Pill */}
          <button
            type="button"
            onClick={toggleMarketOpen}
            aria-label={`Market status: ${marketOpen ? 'Open' : 'Closed'}. Click to toggle simulated market hours.`}
            title="Click to toggle simulated Market Open / Closed"
            className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              marketOpen
                ? 'bg-[#E6F7EE] border-[#0F9D58]/25 text-[#0F9D58] hover:bg-[#d8f3e5]'
                : 'bg-[#FDECEF] border-[#E11D48]/25 text-[#E11D48] hover:bg-[#fbdce2]'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                marketOpen ? 'bg-[#0F9D58] animate-pulse' : 'bg-[#E11D48]'
              }`}
            />
            <span>{marketOpen ? 'Market Open' : 'Market Closed'}</span>
            <span className="hidden md:inline text-[#181615]/60 tabular-nums border-l border-[#181615]/15 pl-2">
              {formatClock(simMinutes)}
            </span>
          </button>

          {/* Play / Pause & Speed */}
          <div
            className="inline-flex items-center rounded-full bg-[#F5F6F8] border border-[#E7E8EC] p-0.5"
            role="group"
            aria-label="Ticker playback controls"
          >
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause live ticker' : 'Play live ticker'}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium text-[#181615] hover:bg-white transition-colors"
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-[#FF5400]" aria-hidden="true" />
                  <span className="hidden md:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-[#0F9D58]" aria-hidden="true" />
                  <span className="hidden md:inline">Play</span>
                </>
              )}
            </button>

            <div className="h-3.5 w-px bg-[#E7E8EC] mx-0.5" />

            {[1, 2, 5].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                aria-label={`Set simulation speed to ${s}x`}
                aria-pressed={speed === s}
                className={`px-2 py-1 rounded-full text-xs font-semibold tabular-nums transition-colors ${
                  speed === s
                    ? 'bg-[#181615] text-white'
                    : 'text-[#6B6A68] hover:text-[#181615]'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          {/* Persistent SIMULATED DATA Badge */}
          <div
            className="relative"
            onMouseEnter={() => setTooltipOpen(true)}
            onMouseLeave={() => setTooltipOpen(false)}
          >
            <button
              type="button"
              onClick={() => setTooltipOpen((v) => !v)}
              onFocus={() => setTooltipOpen(true)}
              onBlur={() => setTooltipOpen(false)}
              aria-describedby="simulated-data-tooltip"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] sm:text-xs font-semibold tracking-wide bg-[#FFE9DB] text-[#B8531E] border border-[#FF5400]/25 hover:bg-[#ffdec9] transition-colors"
            >
              <Radio className="w-3.5 h-3.5 text-[#FF5400]" aria-hidden="true" />
              <span className="hidden xs:inline sm:inline">SIMULATED DATA</span>
              <span className="sm:hidden">SIM</span>
              <Info className="w-3.5 h-3.5 opacity-75" aria-hidden="true" />
            </button>

            {tooltipOpen && (
              <div
                id="simulated-data-tooltip"
                role="tooltip"
                className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] p-3.5 rounded-2xl bg-white border border-[#E7E8EC] text-xs text-[#181615] shadow-elevated z-50 leading-relaxed"
              >
                Market quotes and ML forecasts are generated locally for educational demonstration.
                Not live exchange data and not financial advice.
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
