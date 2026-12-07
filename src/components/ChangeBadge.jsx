import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { formatINR, formatPercent } from '../utils/format';

export const ChangeBadge = React.memo(function ChangeBadge({
  pct,
  amount,
  size = 'sm',
  pill = false,
  className = '',
}) {
  const isPositive = (pct ?? amount ?? 0) >= 0;
  const Icon = isPositive ? ArrowUpRight : ArrowDownRight;
  const colorClass = isPositive ? 'text-[#0F9D58]' : 'text-[#E11D48]';
  const pillBg = isPositive
    ? 'bg-[#E6F7EE] border-[#0F9D58]/20'
    : 'bg-[#FDECEF] border-[#E11D48]/20';

  const textSize = size === 'xs' ? 'text-xs' : size === 'md' ? 'text-sm' : 'text-xs sm:text-sm';

  return (
    <span
      className={`inline-flex items-center gap-1 tabular-nums font-medium ${textSize} ${colorClass} ${
        pill ? `px-2.5 py-0.5 rounded-full border ${pillBg}` : ''
      } ${className}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {amount !== undefined && <span>{formatINR(amount, { showSign: true })}</span>}
      {pct !== undefined && (
        <span>
          {amount !== undefined ? `(${formatPercent(pct)})` : formatPercent(pct)}
        </span>
      )}
    </span>
  );
});
