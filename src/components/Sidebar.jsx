import React from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Home,
  LayoutDashboard,
  Lightbulb,
  Star,
} from 'lucide-react';
import { useMarketStore } from '../store/useMarketStore';

const MOBILE_TABS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'dashboard', label: 'Dash', icon: LayoutDashboard },
  { id: 'portfolio', label: 'Holdings', icon: Briefcase },
  { id: 'watchlist', label: 'Watch', icon: Star },
  { id: 'markets', label: 'Markets', icon: BarChart3 },
  { id: 'trade', label: 'Trade', icon: ArrowLeftRight },
  { id: 'insights', label: 'Insights', icon: Lightbulb },
];

export function Sidebar() {
  const activePage = useMarketStore((s) => s.activePage);
  const setActivePage = useMarketStore((s) => s.setActivePage);

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#E7E8EC] bg-white/95 backdrop-blur-xl px-1 py-1.5 shadow-elevated"
    >
      <div className="grid grid-cols-7 gap-0.5">
        {MOBILE_TABS.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActivePage(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#FF5400] bg-[#FFE9DB]/60'
                  : 'text-[#6B6A68] hover:text-[#181615]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" aria-hidden="true" />
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
