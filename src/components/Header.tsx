import React from 'react';
import { Heart, Sparkles, Bell, Camera, TrendingDown } from 'lucide-react';
import { WishlistItem, NotificationAlert } from '../types';

interface HeaderProps {
  wishlist: WishlistItem[];
  notifications: NotificationAlert[];
  onOpenWishlist: () => void;
  onOpenAiAssistant: () => void;
  onOpenVirtualTryOn?: () => void;
  onOpenPriceScanner?: () => void;
  activeNav: string;
  setActiveNav: (nav: string) => void;
  onSelectCategory: (cat: string) => void;
}

const NAV_ITEMS = [
  { label: 'All products', category: 'All' },
  { label: 'Skincare', category: 'Skincare' },
  { label: 'Lipsticks', category: 'Lipsticks' },
  { label: 'Serums', category: 'Serums' },
];

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600';

export const Header: React.FC<HeaderProps> = ({
  wishlist,
  notifications,
  onOpenWishlist,
  onOpenAiAssistant,
  onOpenVirtualTryOn,
  onOpenPriceScanner,
  activeNav,
  setActiveNav,
  onSelectCategory,
}) => {
  const unreadAlerts = notifications.filter((n) => !n.read).length;

  const goCategory = (category: string) => {
    setActiveNav('catalog');
    onSelectCategory(category);
  };

  const badge =
    'absolute -top-0.5 -right-0.5 bg-rose-600 text-white text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-stone-200 text-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 h-14">
          {/* Wordmark with 3-cell strip mark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              goCategory('All');
            }}
            className={`flex items-center gap-2 font-serif text-xl font-bold text-stone-900 whitespace-nowrap shrink-0 ${focusRing}`}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="1" y="7" width="6" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <rect x="9" y="7" width="6" height="10" rx="1.5" fill="#f9a35a" />
              <rect x="17" y="7" width="6" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span>Skinora</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm">
            {NAV_ITEMS.map(({ label, category }) => {
              const active = activeNav === 'catalog' && category === 'All';
              return (
                <button
                  key={category}
                  onClick={() => goCategory(category)}
                  className={`whitespace-nowrap shrink-0 transition-colors ${focusRing} ${
                    active
                      ? 'text-rose-700 underline decoration-2 decoration-rose-600 underline-offset-[6px]'
                      : 'text-stone-700 hover:text-rose-700'
                  }`}
                >
                  {label}
                </button>
              );
            })}
            <button
              onClick={onOpenPriceScanner}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 font-semibold text-rose-700 hover:text-rose-800 transition-colors ${focusRing}`}
            >
              <TrendingDown className="w-4 h-4" />
              <span>Compare a product</span>
            </button>
          </nav>

          <div className="flex items-center gap-1 shrink-0">
            {/* Compare is in the nav on md+, so surface it as an icon below md */}
            <button
              type="button"
              onClick={onOpenPriceScanner}
              className={`md:hidden p-2 rounded-lg text-rose-700 hover:bg-rose-50 ${focusRing}`}
              title="Compare any product name or URL"
              aria-label="Compare a product"
            >
              <TrendingDown className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenVirtualTryOn}
              className={`flex items-center gap-1.5 p-2 rounded-lg text-sm text-stone-700 hover:bg-rose-50 transition-colors ${focusRing}`}
              title="Open Camera Virtual Try-On"
              aria-label="Camera Try-On"
            >
              <Camera className="w-5 h-5" />
              <span className="hidden sm:inline">Try-on</span>
            </button>

            <button
              type="button"
              onClick={onOpenAiAssistant}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors ${focusRing}`}
              title="Skin Match AI"
              aria-label="Skin Match AI"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Skin match</span>
            </button>

            <button
              onClick={onOpenWishlist}
              className={`relative p-2 rounded-lg text-stone-700 hover:bg-rose-50 transition-colors ${focusRing}`}
              title="Saved Items & Price Alerts"
              aria-label="Wishlist and Price Drop Alerts"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && <span className={badge}>{wishlist.length}</span>}
            </button>

            <button
              onClick={onOpenWishlist}
              className={`relative p-2 rounded-lg text-stone-700 hover:bg-rose-50 transition-colors ${focusRing}`}
              title="Price Drop Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadAlerts > 0 && <span className={badge}>{unreadAlerts}</span>}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
