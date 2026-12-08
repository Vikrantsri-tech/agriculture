import { useState } from 'react';
import { Sprout, Menu, X } from 'lucide-react';
import { NAV_ITEMS } from '@/lib/nav';
import OverviewPage from '@/pages/OverviewPage';
import PrecisionPage from '@/pages/PrecisionPage';
import ColdChainPage from '@/pages/ColdChainPage';
import VisionPage from '@/pages/VisionPage';
import MandiPage from '@/pages/MandiPage';
import LogisticsPage from '@/pages/LogisticsPage';

export default function App() {
  const [active, setActive] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = (id: string) => {
    setActive(id);
    setMobileOpen(false);
    window.scrollTo({ top: 0 });
  };

  const pages: Record<string, React.ReactNode> = {
    overview: <OverviewPage onNavigate={navigate} />,
    precision: <PrecisionPage />,
    coldchain: <ColdChainPage />,
    vision: <VisionPage />,
    mandi: <MandiPage />,
    logistics: <LogisticsPage />,
  };

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-5 py-6">
        <div className="rounded-xl bg-green-700 p-2 text-white">
          <Sprout size={20} />
        </div>
        <div>
          <p className="text-base font-extrabold leading-tight text-stone-900">AgriSense</p>
          <p className="text-[11px] font-medium text-stone-400">Climate resilience platform</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {NAV_ITEMS.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                isActive
                  ? 'bg-green-50 text-green-800 ring-1 ring-green-200'
                  : 'text-stone-600 hover:bg-stone-100'
              }`}
            >
              <item.icon size={18} className={isActive ? 'text-green-700' : 'text-stone-400'} />
              <span className="flex-1">
                <span className={`block text-sm font-semibold ${isActive ? 'text-green-800' : 'text-stone-800'}`}>
                  {item.label}
                </span>
                <span className="block text-[11px] text-stone-400">{item.description}</span>
              </span>
            </button>
          );
        })}
      </nav>
      <div className="border-t border-stone-200 px-5 py-4">
        <p className="text-[11px] leading-relaxed text-stone-400">
          Built for smallholder resilience — precision farming, cold chain, markets and mobility in one place.
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-stone-200 bg-white lg:block">
        {sidebar}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-stone-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">{sidebar}</aside>
        </div>
      )}

      <div className="flex min-h-screen flex-1 flex-col lg:pl-64">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
          <div className="flex items-center gap-2">
            <div className="rounded-lg bg-green-700 p-1.5 text-white">
              <Sprout size={16} />
            </div>
            <p className="font-extrabold text-stone-900">AgriSense</p>
          </div>
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-stone-600 hover:bg-stone-100"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
          {pages[active] ?? pages.overview}
        </main>

        <footer className="border-t border-stone-200 px-6 py-4 text-center text-[11px] text-stone-400">
          AgriSense · Precision agriculture, cold chain, crop vision, mandi pricing & rural logistics
        </footer>
      </div>
    </div>
  );
}
