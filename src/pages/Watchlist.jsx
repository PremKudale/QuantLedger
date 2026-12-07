import React, { useMemo, useState } from 'react';
import { Reorder } from 'framer-motion';
import {
  ArrowLeftRight,
  GripVertical,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { ChangeBadge } from '../components/ChangeBadge';
import { PriceDisplay } from '../components/PriceDisplay';
import { Sparkline } from '../components/Sparkline';
import { STOCK_MAP, STOCKS } from '../data/stocks';
import { useMarketStore } from '../store/useMarketStore';

export function Watchlist() {
  const [query, setQuery] = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [starredOnly, setStarredOnly] = useState(false);

  const watchlist = useMarketStore((s) => s.watchlist);
  const starred = useMarketStore((s) => s.starred);
  const prices = useMarketStore((s) => s.prices);
  const prevCloses = useMarketStore((s) => s.prevCloses);
  const flashes = useMarketStore((s) => s.flashes);
  const intradayHistory = useMarketStore((s) => s.intradayHistory);

  const addToWatchlist = useMarketStore((s) => s.addToWatchlist);
  const removeFromWatchlist = useMarketStore((s) => s.removeFromWatchlist);
  const reorderWatchlist = useMarketStore((s) => s.reorderWatchlist);
  const toggleStar = useMarketStore((s) => s.toggleStar);
  const openTradeForTicker = useMarketStore((s) => s.openTradeForTicker);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return STOCKS.filter((s) => {
      if (!q) return !watchlist.includes(s.ticker);
      return (
        s.ticker.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q)
      );
    }).slice(0, 6);
  }, [query, watchlist]);

  const visibleTickers = useMemo(() => {
    if (!starredOnly) return watchlist;
    return watchlist.filter((t) => starred.includes(t));
  }, [watchlist, starred, starredOnly]);

  const handleSelectSuggestion = (ticker) => {
    addToWatchlist(ticker);
    setQuery('');
    setDropdownOpen(false);
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="text-[11px] uppercase tracking-widest text-[#6B6A68] font-medium">
          Curated Monitor
        </span>
        <h1 className="font-display font-light text-3xl sm:text-4xl text-[#181615] tracking-tight mt-0.5">
          Watchlist
        </h1>
      </div>

      {/* Top Controls: Autocomplete Search + Filter */}
      <div className="arch-card rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-20">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#6B6A68] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onBlur={() => setTimeout(() => setDropdownOpen(false), 160)}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Search stocks to add (e.g. RELIANCE, TCS, INFY)..."
            aria-label="Search tickers to add to watchlist"
            className="w-full pl-10 pr-4 py-2.5 rounded-full bg-[#F5F6F8] border border-[#E7E8EC] text-sm text-[#181615] placeholder:text-[#9A9895] focus:outline-none focus:border-[#181615]"
          />

          {dropdownOpen && suggestions.length > 0 && (
            <div
              role="listbox"
              aria-label="Stock suggestions"
              className="absolute left-0 right-0 mt-2 rounded-2xl bg-white border border-[#E7E8EC] shadow-elevated overflow-hidden z-30"
            >
              {suggestions.map((stock) => {
                const already = watchlist.includes(stock.ticker);
                return (
                  <button
                    key={stock.ticker}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      if (!already) handleSelectSuggestion(stock.ticker);
                    }}
                    disabled={already}
                    className={`w-full px-4 py-2.5 flex items-center justify-between text-left text-sm transition-colors ${
                      already
                        ? 'opacity-45 cursor-default'
                        : 'hover:bg-[#F5F6F8] cursor-pointer'
                    }`}
                  >
                    <div>
                      <span className="font-display font-semibold text-[#181615]">
                        {stock.ticker}
                      </span>
                      <span className="ml-2 text-xs text-[#6B6A68]">
                        {stock.name}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-[#FF5400] inline-flex items-center gap-1">
                      {already ? (
                        'In Watchlist'
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" /> Add
                        </>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3">
          <span className="text-xs text-[#6B6A68] hidden md:inline">
            Drag cards to reorder
          </span>
          <button
            type="button"
            onClick={() => setStarredOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition-colors ${
              starredOnly
                ? 'bg-[#FFF6CC] border-[#F2E49D] text-[#181615]'
                : 'bg-[#F5F6F8] border-[#E7E8EC] text-[#6B6A68] hover:text-[#181615]'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${starredOnly ? 'fill-[#FF5400] text-[#FF5400]' : ''}`} />
            <span>{starredOnly ? 'Showing Starred' : 'All Watchlist'}</span>
          </button>
        </div>
      </div>

      {/* Watchlist Cards */}
      {visibleTickers.length === 0 ? (
        <div className="arch-card rounded-3xl p-10 text-center text-sm text-[#6B6A68]">
          {starredOnly
            ? 'No starred stocks in your watchlist. Star a card or switch to All Watchlist.'
            : 'Your watchlist is empty. Use the search box above to add stocks.'}
        </div>
      ) : starredOnly ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleTickers.map((ticker) => {
            const stock = STOCK_MAP[ticker];
            if (!stock) return null;
            const price = prices[ticker] ?? stock.basePrice;
            const prev = prevCloses[ticker] ?? price;
            const diff = price - prev;
            const pct = prev > 0 ? (diff / prev) * 100 : 0;

            return (
              <div
                key={ticker}
                className="arch-card rounded-3xl p-5 flex items-center justify-between gap-4"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleStar(ticker)}
                      aria-label={`Unstar ${ticker}`}
                      className="text-[#FF5400]"
                    >
                      <Star className="w-4 h-4 fill-[#FF5400]" />
                    </button>
                    <span className="font-display font-semibold text-base text-[#181615]">
                      {ticker}
                    </span>
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#E0ECFF] text-[#181615]">
                      {stock.sector}
                    </span>
                  </div>
                  <div className="text-xs text-[#6B6A68] mt-1 truncate">{stock.name}</div>
                </div>

                <Sparkline
                  data={intradayHistory[ticker] ?? []}
                  positive={pct >= 0}
                  width={92}
                  height={32}
                />

                <div className="text-right shrink-0">
                  <PriceDisplay
                    value={price}
                    flash={flashes[ticker]}
                    className="font-semibold text-base text-[#181615]"
                  />
                  <div className="mt-0.5">
                    <ChangeBadge pct={pct} size="xs" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Reorder.Group
          axis="y"
          values={watchlist}
          onReorder={reorderWatchlist}
          className="space-y-3"
        >
          {watchlist.map((ticker) => {
            const stock = STOCK_MAP[ticker];
            if (!stock) return null;
            const price = prices[ticker] ?? stock.basePrice;
            const prev = prevCloses[ticker] ?? price;
            const diff = price - prev;
            const pct = prev > 0 ? (diff / prev) * 100 : 0;
            const isStarred = starred.includes(ticker);

            return (
              <Reorder.Item
                key={ticker}
                value={ticker}
                className="arch-card rounded-3xl p-4 sm:px-6 sm:py-4 hover:border-[#181615]/25 transition-colors cursor-grab active:cursor-grabbing"
              >
                <div className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-7 sm:col-span-5 flex items-center gap-3 min-w-0">
                    <GripVertical
                      className="w-4 h-4 text-[#9A9895] shrink-0"
                      aria-hidden="true"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleStar(ticker);
                      }}
                      aria-label={isStarred ? `Remove star from ${ticker}` : `Star ${ticker}`}
                      className="p-1 rounded-lg hover:bg-[#F5F6F8] transition-colors shrink-0"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          isStarred ? 'text-[#FF5400] fill-[#FF5400]' : 'text-[#9A9895]'
                        }`}
                      />
                    </button>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-semibold text-base text-[#181615]">
                          {ticker}
                        </span>
                        <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#F5F6F8] text-[#6B6A68] hidden md:inline">
                          {stock.sector}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B6A68] truncate">{stock.name}</p>
                    </div>
                  </div>

                  <div className="hidden sm:flex sm:col-span-3 justify-center">
                    <Sparkline
                      data={intradayHistory[ticker] ?? []}
                      positive={pct >= 0}
                      width={112}
                      height={32}
                    />
                  </div>

                  <div className="col-span-5 sm:col-span-4 flex items-center justify-end gap-3">
                    <div className="text-right">
                      <PriceDisplay
                        value={price}
                        flash={flashes[ticker]}
                        className="font-display font-semibold text-sm sm:text-base text-[#181615]"
                      />
                      <div className="mt-0.5">
                        <ChangeBadge amount={diff} pct={pct} size="xs" />
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openTradeForTicker(ticker)}
                        title={`Trade ${ticker}`}
                        aria-label={`Trade ${ticker}`}
                        className="p-1.5 sm:p-2 rounded-full bg-[#F5F6F8] hover:bg-[#181615] hover:text-white text-[#181615] transition-colors"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromWatchlist(ticker)}
                        title={`Remove ${ticker} from watchlist`}
                        aria-label={`Remove ${ticker} from watchlist`}
                        className="p-1.5 sm:p-2 rounded-full bg-[#F5F6F8] hover:bg-[#FDECEF] text-[#6B6A68] hover:text-[#E11D48] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      )}
    </div>
  );
}
