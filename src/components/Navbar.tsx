import {ShoppingBag} from 'lucide-react';
import type {StoreThemeTokens} from '../lib/themes.ts';

export type AppView = 'mall' | 'store' | 'admin';

interface NavbarProps {
  mallName: string;
  currentView: AppView;
  isAdmin?: boolean;
  cartCount?: number;
  storeTheme?: StoreThemeTokens;
  onNavigateMall: (sectionId?: string) => void;
  onNavigateAdmin: () => void;
  onOpenCart?: () => void;
}

export function Navbar({
  mallName,
  currentView,
  isAdmin = false,
  cartCount = 0,
  storeTheme,
  onNavigateMall,
  onNavigateAdmin,
  onOpenCart,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateMall();
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 rounded"
        >
          {mallName}
        </a>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <a
            href="#stores"
            onClick={(e) => {
              e.preventDefault();
              onNavigateMall('stores');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-8 decoration-slate-300 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            المتاجر
          </a>
          <a
            href="#features"
            onClick={(e) => {
              e.preventDefault();
              onNavigateMall('features');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-8 decoration-slate-300 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            المزايا
          </a>
          <a
            href="#contact"
            onClick={(e) => {
              e.preventDefault();
              onNavigateMall('contact');
            }}
            className="hover:text-slate-900 hover:underline underline-offset-8 decoration-slate-300 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            تواصل معنا
          </a>
          {isAdmin && (
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                onNavigateAdmin();
              }}
              className={`transition-colors whitespace-nowrap shrink-0 py-1 ${
                currentView === 'admin'
                  ? 'text-slate-900 font-bold underline underline-offset-8 decoration-slate-900'
                  : 'hover:text-slate-900 hover:underline underline-offset-8 decoration-slate-300'
              }`}
            >
              لوحة التحكم
            </a>
          )}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-3 shrink-0">
          {currentView === 'store' && onOpenCart ? (
            <button
              type="button"
              onClick={onOpenCart}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
                storeTheme
                  ? `${storeTheme.primaryBg} ${storeTheme.primaryHoverBg} ${storeTheme.ringClass}`
                  : 'bg-slate-900 hover:bg-slate-800 focus-visible:ring-slate-900'
              }`}
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              <span>السلة</span>
              <span className="tabular-nums">({cartCount})</span>
            </button>
          ) : !isAdmin ? null : currentView === 'admin' ? (
            <button
              type="button"
              onClick={() => onNavigateMall()}
              className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              عرض المول
            </button>
          ) : (
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="inline-flex items-center rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              إدارة المول
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
