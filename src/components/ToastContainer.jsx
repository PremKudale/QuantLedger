import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Newspaper, TrendingDown, TrendingUp, X } from 'lucide-react';
import { useMarketStore } from '../store/useMarketStore';

export function ToastContainer() {
  const toasts = useMarketStore((s) => s.toasts);
  const dismissToast = useMarketStore((s) => s.dismissToast);

  return (
    <div
      className="fixed bottom-20 lg:bottom-6 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const isNews = toast.type === 'news';
          const isUp = toast.direction === 'up';
          const Icon = isNews
            ? isUp
              ? TrendingUp
              : TrendingDown
            : toast.type === 'trade'
            ? CheckCircle2
            : Newspaper;

          const iconColor = isNews
            ? isUp
              ? 'text-[#0F9D58]'
              : 'text-[#E11D48]'
            : 'text-[#FF5400]';

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className="pointer-events-auto bg-white rounded-2xl p-4 shadow-elevated border border-[#E7E8EC] flex items-start gap-3"
            >
              <div className={`mt-0.5 shrink-0 ${iconColor}`}>
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs sm:text-sm font-medium text-[#181615] leading-snug">
                  {toast.title}
                </p>
                {toast.subtitle && (
                  <p className="text-[11px] text-[#6B6A68] mt-0.5">{toast.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="text-[#6B6A68] hover:text-[#181615] p-0.5 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
