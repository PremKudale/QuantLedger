import React from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
import { ToastContainer } from './ToastContainer';

export function Layout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-white text-[#181615] pb-20 lg:pb-0">
      <Header />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-[#ECEEF2] bg-[#F8F9FB] py-5 px-4 sm:px-8 text-xs text-[#6B6A68]">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium text-[#181615]">
            Educational prototype. Not financial advice.
          </span>
          <span>
            QuantLedger — Quantitative paper trading &amp; ML forecasting desk. Prices &amp; forecasts are locally simulated.
          </span>
        </div>
      </footer>

      <Sidebar />
      <ToastContainer />
    </div>
  );
}
