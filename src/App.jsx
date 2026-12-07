import React, { useEffect } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Home } from './pages/Home';
import { Insights } from './pages/Insights';
import { Markets } from './pages/Markets';
import { Portfolio } from './pages/Portfolio';
import { Trade } from './pages/Trade';
import { Watchlist } from './pages/Watchlist';
import { useMarketStore } from './store/useMarketStore';

const PAGE_COMPONENTS = {
  home: Home,
  dashboard: Dashboard,
  portfolio: Portfolio,
  watchlist: Watchlist,
  markets: Markets,
  trade: Trade,
  insights: Insights,
};

export default function App() {
  const activePage = useMarketStore((s) => s.activePage);
  const isPlaying = useMarketStore((s) => s.isPlaying);
  const marketOpen = useMarketStore((s) => s.marketOpen);
  const speed = useMarketStore((s) => s.speed);
  const tick = useMarketStore((s) => s.tick);
  const triggerNewsEvent = useMarketStore((s) => s.triggerNewsEvent);

  // Live random-walk ticks (1.5s base, scaled by speed)
  useEffect(() => {
    if (!isPlaying || !marketOpen) return undefined;
    const intervalMs = Math.max(250, Math.round(1500 / speed));
    const timer = setInterval(() => {
      tick();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, marketOpen, speed, tick]);

  // Occasional simulated news event (~60s base, scaled by speed)
  useEffect(() => {
    if (!isPlaying || !marketOpen) return undefined;
    const intervalMs = Math.max(8000, Math.round(60000 / speed));
    const timer = setInterval(() => {
      triggerNewsEvent();
    }, intervalMs);
    return () => clearInterval(timer);
  }, [isPlaying, marketOpen, speed, triggerNewsEvent]);

  const ActivePageComponent = PAGE_COMPONENTS[activePage] ?? Home;

  return (
    <MotionConfig reducedMotion="user">
      <Layout>
        <AnimatePresence mode="wait">
          <motion.div
            key={activePage}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
          >
            <ActivePageComponent />
          </motion.div>
        </AnimatePresence>
      </Layout>
    </MotionConfig>
  );
}
