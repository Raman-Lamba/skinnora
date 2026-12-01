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
  // Home page: forest header that continues the dark hero.
  dark?: boolean;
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
  dark = false,
}) => {
  const unreadAlerts = notifications.filter((n) => !n.read).length;

  const t = dark
    ? {
        bar: 'bg-[#13261d] border-white/10 text-[#efe6d8]', word: 'text-[#efe6d8]',
        active: 'text-[#efe6d8] underline decoration-2 decoration-[#ff6b5b] underline-offset-[6px]',
        link: 'text-[#efe6d8]/70 hover:text-[#efe6d8]', strong: 'text-[#efe6d8] hover:text-white',
        icon: 'text-[#efe6d8]/80 hover:bg-white/10 hover:text-[#efe6d8]',
        cta: 'bg-[#efe6d8] text-[#13261d] hover:bg-white rounded-full', badge: 'bg-[#ff6b5b] text-[#13261d]',
      }
    : {
        bar: 'bg-white border-stone-200 text-stone-800', word: 'text-stone-900',
        active: 'text-rose-700 underline decoration-2 decoration-rose-600 underline-offset-[6px]',
        link: 'text-stone-700 hover:text-rose-700', strong: 'text-rose-700 hover:text-rose-800',
        icon: 'text-stone-700 hover:bg-rose-50',
        cta: 'bg-rose-600 text-white hover:bg-rose-700 rounded-lg', badge: 'bg-rose-600 text-white',
      };

  const badge =
    `absolute -top-0.5 -right-0.5 ${t.badge} text-[10px] font-bold rounded-full h-4 min-w-4 px-1 flex items-center justify-center`;

  return (
    <header className={`sticky top-0 z-40 border-b transition-colors ${t.bar}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 h-14">
          {/* Wordmark with 3-cell strip mark */}
          <a
            href="#/"
            className={`flex items-center gap-2 font-serif text-xl font-bold ${t.word} whitespace-nowrap shrink-0 ${focusRing}`}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="1" y="7" width="6" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <rect x="9" y="7" width="6" height="10" rx="1.5" fill={dark ? "#ff6b5b" : "#f9a35a"} />
              <rect x="17" y="7" width="6" height="10" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span>Skinora</span>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm">
            {NAV_ITEMS.map(({ label, category }) => {
              const active = activeNav === category;
              return (
                <a
                  key={category}
                  href={category === 'All' ? '#/' : `#/${category.toLowerCase()}`}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 transition-colors ${focusRing} ${
active ? t.active : t.link}`}
                >
                  {label}
                </a>
              );
            })}
            <button
              onClick={onOpenPriceScanner}
              className={`flex items-center gap-1.5 whitespace-nowrap shrink-0 font-semibold ${t.strong} transition-colors ${focusRing}`}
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
              className={`md:hidden p-2 rounded-lg ${t.icon} ${focusRing}`}
              title="Compare any product name or URL"
              aria-label="Compare a product"
            >
              <TrendingDown className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={onOpenVirtualTryOn}
              className={`flex items-center gap-1.5 p-2 rounded-lg text-sm ${t.icon} transition-colors ${focusRing}`}
              title="Open Face Studio"
              aria-label="Face Studio"
            >
              <Camera className="w-5 h-5" />
              <span className="hidden sm:inline">Face Studio</span>
            </button>

            <button
              type="button"
              onClick={onOpenAiAssistant}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-sm font-semibold ${t.cta} transition-colors ${focusRing}`}
              title="Skin Match AI"
              aria-label="Skin Match AI"
            >
              <Sparkles className="w-4 h-4" />
              <span className="hidden sm:inline">Skin match</span>
            </button>

            <button
              onClick={onOpenWishlist}
              className={`relative p-2 rounded-lg ${t.icon} transition-colors ${focusRing}`}
              title="Saved Items & Price Alerts"
              aria-label="Wishlist and Price Drop Alerts"
            >
              <Heart className="w-5 h-5" />
              {wishlist.length > 0 && <span className={badge}>{wishlist.length}</span>}
            </button>

            <button
              onClick={onOpenWishlist}
              className={`relative p-2 rounded-lg ${t.icon} transition-colors ${focusRing}`}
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
