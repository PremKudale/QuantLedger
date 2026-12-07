import React from 'react';
import { formatINR } from '../utils/format';

export const PriceDisplay = React.memo(function PriceDisplay({
  value,
  flash,
  className = '',
  decimals = 2,
}) {
  const flashClass =
    flash === 'up'
      ? 'text-[#0F9D58] bg-[#E6F7EE]'
      : flash === 'down'
      ? 'text-[#E11D48] bg-[#FDECEF]'
      : 'bg-transparent';

  return (
    <span
      className={`inline-flex items-center rounded-md px-1 -mx-1 tabular-nums transition-colors duration-300 ${flashClass} ${className}`}
    >
      {formatINR(value, { decimals })}
    </span>
  );
});
