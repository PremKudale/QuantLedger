import { create } from 'zustand';
import {
  INITIAL_HOLDINGS,
  INITIAL_TRANSACTIONS,
  INITIAL_VIRTUAL_CASH,
  INITIAL_WATCHLIST,
  STOCKS,
} from '../data/stocks';
import {
  generateMarketDataset,
  generateNewsEvent,
  stepLiveTick,
} from '../engine/market';

const dataset = generateMarketDataset(STOCKS, 20261207);

let flashClearTimer = null;
let toastCounter = 0;

export const useMarketStore = create((set, get) => ({
  // Market dataset & live state
  dailyHistory: dataset.dailyHistory,
  intradayHistory: dataset.intradayHistory,
  indexMultiplier: dataset.indexMultiplier,
  prices: { ...dataset.initialPrices },
  prevCloses: { ...dataset.prevCloses },
  flashes: {},

  // Portfolio & paper trading state
  cash: INITIAL_VIRTUAL_CASH,
  holdings: INITIAL_HOLDINGS,
  transactions: INITIAL_TRANSACTIONS,

  // Watchlist state
  watchlist: INITIAL_WATCHLIST,
  starred: ['TCS', 'RELIANCE', 'TATAMOTORS'],

  // Simulation controls
  isPlaying: true,
  speed: 1,
  marketOpen: true,
  simMinutes: 10 * 60 + 42, // 10:42 IST

  // UI Navigation
  activePage: 'home',
  selectedTradeTicker: 'RELIANCE',
  toasts: [],
  newsLog: [],

  setActivePage: (page) => set({ activePage: page }),

  openTradeForTicker: (ticker) =>
    set({
      selectedTradeTicker: ticker,
      activePage: 'trade',
    }),

  setSelectedTradeTicker: (ticker) => set({ selectedTradeTicker: ticker }),

  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),

  setSpeed: (speed) => set({ speed }),

  toggleMarketOpen: () =>
    set((s) => {
      const nextOpen = !s.marketOpen;
      const nextMinutes = nextOpen
        ? s.simMinutes >= 15 * 60 + 30
          ? 9 * 60 + 15
          : s.simMinutes
        : 15 * 60 + 35;
      return {
        marketOpen: nextOpen,
        simMinutes: nextMinutes,
      };
    }),

  tick: () => {
    const state = get();
    if (!state.isPlaying || !state.marketOpen) return;

    const { nextPrices, flashes } = stepLiveTick(STOCKS, state.prices);
    const nextSimMinutes = state.simMinutes + 2;
    const stillOpen = nextSimMinutes < 15 * 60 + 30;

    set({
      prices: nextPrices,
      flashes,
      simMinutes: stillOpen ? nextSimMinutes : 15 * 60 + 30,
      marketOpen: stillOpen,
    });

    if (flashClearTimer) clearTimeout(flashClearTimer);
    flashClearTimer = setTimeout(() => {
      set({ flashes: {} });
    }, 400);
  },

  triggerNewsEvent: () => {
    const state = get();
    if (!state.isPlaying || !state.marketOpen) return;

    const event = generateNewsEvent(STOCKS, state.prices);
    const nextPrices = {
      ...state.prices,
      [event.ticker]: event.nextPrice,
    };

    set({
      prices: nextPrices,
      flashes: { [event.ticker]: event.direction },
      newsLog: [{ ...event, id: `news-${Date.now()}` }, ...state.newsLog].slice(0, 10),
    });

    get().addToast({
      title: event.headline,
      type: 'news',
      direction: event.direction,
    });

    if (flashClearTimer) clearTimeout(flashClearTimer);
    flashClearTimer = setTimeout(() => {
      set({ flashes: {} });
    }, 400);
  },

  addToast: ({ title, subtitle, type = 'info', direction }) => {
    toastCounter += 1;
    const id = `toast-${Date.now()}-${toastCounter}`;
    set((s) => ({
      toasts: [...s.toasts.slice(-3), { id, title, subtitle, type, direction }],
    }));
    setTimeout(() => {
      get().dismissToast(id);
    }, 5200);
  },

  dismissToast: (id) =>
    set((s) => ({
      toasts: s.toasts.filter((t) => t.id !== id),
    })),

  addToWatchlist: (ticker) =>
    set((s) => {
      if (s.watchlist.includes(ticker)) return s;
      return { watchlist: [ticker, ...s.watchlist] };
    }),

  removeFromWatchlist: (ticker) =>
    set((s) => ({
      watchlist: s.watchlist.filter((t) => t !== ticker),
    })),

  reorderWatchlist: (newOrder) => set({ watchlist: newOrder }),

  toggleStar: (ticker) =>
    set((s) => ({
      starred: s.starred.includes(ticker)
        ? s.starred.filter((t) => t !== ticker)
        : [...s.starred, ticker],
    })),

  executeTrade: ({ ticker, side, quantity }) => {
    const state = get();
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      return { ok: false, error: 'Enter a valid whole number of shares.' };
    }

    const livePrice = state.prices[ticker];
    if (!Number.isFinite(livePrice)) {
      return { ok: false, error: 'Selected stock price unavailable.' };
    }

    const total = Number((qty * livePrice).toFixed(2));

    if (side === 'BUY') {
      if (total > state.cash) {
        return { ok: false, error: 'Insufficient virtual cash for this order.' };
      }

      const existing = state.holdings.find((h) => h.ticker === ticker);
      let nextHoldings;
      if (existing) {
        const newQty = existing.quantity + qty;
        const newAvg = (existing.quantity * existing.avgBuyPrice + total) / newQty;
        nextHoldings = state.holdings.map((h) =>
          h.ticker === ticker
            ? { ...h, quantity: newQty, avgBuyPrice: Number(newAvg.toFixed(2)) }
            : h,
        );
      } else {
        nextHoldings = [...state.holdings, { ticker, quantity: qty, avgBuyPrice: livePrice }];
      }

      const tx = {
        id: `tx-${Date.now()}`,
        ticker,
        side: 'BUY',
        quantity: qty,
        price: livePrice,
        total,
        timestamp: new Date().toISOString(),
        note: 'Paper market order',
      };

      set({
        cash: Number((state.cash - total).toFixed(2)),
        holdings: nextHoldings,
        transactions: [tx, ...state.transactions],
      });

      get().addToast({
        title: `Bought ${qty} ${ticker} @ ₹${livePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        subtitle: 'Virtual paper order filled',
        type: 'trade',
        direction: 'up',
      });

      return { ok: true, tx };
    }

    if (side === 'SELL') {
      const existing = state.holdings.find((h) => h.ticker === ticker);
      if (!existing || existing.quantity < qty) {
        return { ok: false, error: `Insufficient ${ticker} shares to sell.` };
      }

      const remainingQty = existing.quantity - qty;
      const nextHoldings =
        remainingQty === 0
          ? state.holdings.filter((h) => h.ticker !== ticker)
          : state.holdings.map((h) =>
              h.ticker === ticker ? { ...h, quantity: remainingQty } : h,
            );

      const tx = {
        id: `tx-${Date.now()}`,
        ticker,
        side: 'SELL',
        quantity: qty,
        price: livePrice,
        total,
        timestamp: new Date().toISOString(),
        note: 'Paper market order',
      };

      set({
        cash: Number((state.cash + total).toFixed(2)),
        holdings: nextHoldings,
        transactions: [tx, ...state.transactions],
      });

      get().addToast({
        title: `Sold ${qty} ${ticker} @ ₹${livePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
        subtitle: 'Virtual proceeds credited to cash',
        type: 'trade',
        direction: 'down',
      });

      return { ok: true, tx };
    }

    return { ok: false, error: 'Invalid order side.' };
  },
}));
