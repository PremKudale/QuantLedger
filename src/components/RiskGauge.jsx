import React from 'react';
import { motion } from 'framer-motion';

export function RiskGauge({ score = 0, label = 'Moderate', volatilityPct = 0, concentrationPct = 0 }) {
  const clamped = Math.max(0, Math.min(100, score));
  const angle = -90 + (clamped / 100) * 180;

  const badgeColor =
    clamped >= 72
      ? 'text-[#E11D48] bg-[#FDECEF] border-[#E11D48]/20'
      : clamped >= 48
      ? 'text-[#B8531E] bg-[#FFE9DB] border-[#FF5400]/25'
      : 'text-[#0F9D58] bg-[#E6F7EE] border-[#0F9D58]/20';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-56 h-32 flex items-end justify-center">
        <svg viewBox="0 0 200 115" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="riskArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0F9D58" />
              <stop offset="50%" stopColor="#FF5400" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
          </defs>

          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="#ECEEF2"
            strokeWidth="14"
            strokeLinecap="round"
          />

          <path
            d="M 20 100 A 80 80 0 0 1 180 100"
            fill="none"
            stroke="url(#riskArcGrad)"
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray="251.3"
            strokeDashoffset={251.3 - (251.3 * clamped) / 100}
          />

          <motion.g
            initial={{ rotate: -90 }}
            animate={{ rotate: angle }}
            transition={{ type: 'spring', stiffness: 120, damping: 16 }}
            style={{ transformOrigin: '100px 100px' }}
          >
            <line
              x1="100"
              y1="100"
              x2="100"
              y2="34"
              stroke="#181615"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="100" cy="100" r="6" fill="#FF5400" />
          </motion.g>
        </svg>
      </div>

      <div className="mt-1 flex items-center gap-2.5">
        <span className="font-display text-3xl font-semibold text-[#181615] tabular-nums">
          {clamped}
        </span>
        <span className="text-xs text-[#6B6A68]">/ 100</span>
        <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${badgeColor}`}>
          {label} Risk
        </span>
      </div>

      <div className="mt-4 w-full grid grid-cols-2 gap-3 text-center">
        <div className="rounded-2xl bg-[#F5F6F8] py-2.5 px-3">
          <div className="text-[11px] text-[#6B6A68] uppercase tracking-wider">Est. Volatility</div>
          <div className="mt-0.5 font-display text-sm font-semibold tabular-nums text-[#181615]">
            {volatilityPct.toFixed(1)}%
          </div>
        </div>
        <div className="rounded-2xl bg-[#F5F6F8] py-2.5 px-3">
          <div className="text-[11px] text-[#6B6A68] uppercase tracking-wider">Top Position</div>
          <div className="mt-0.5 font-display text-sm font-semibold tabular-nums text-[#181615]">
            {concentrationPct.toFixed(1)}%
          </div>
        </div>
      </div>
    </div>
  );
}
