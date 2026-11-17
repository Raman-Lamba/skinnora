import type { WishlistItem, NotificationAlert } from '../src/types';
import type { UserState } from './db';

export const today = () => new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });

const seedAlert = (): NotificationAlert => ({
  id: 'alert-seed-1',
  productId: 'prod-dot-key-cica-serum',
  productTitle: 'Dot & Key 10% Niacinamide + Cica Spot Clarifying Face Serum (30 ml)',
  brand: 'Dot & Key',
  storeName: 'Nykaa',
  oldPrice: 549,
  newPrice: 499,
  targetPrice: 510,
  timestamp: '2 hours ago',
  read: false,
});

function seedWishlist(): WishlistItem[] {
  return [
    { productId: 'prod-dot-key-cica-serum', addedAt: new Date(Date.now() - 3 * 86400000).toISOString(), targetAlertPrice: 510, alertTriggered: true, lastAlertDate: today() },
    { productId: 'prod-maybelline-superstay', addedAt: new Date(Date.now() - 7 * 86400000).toISOString(), targetAlertPrice: 470, alertTriggered: true, lastAlertDate: today() },
  ];
}

/** Seeds the sample wishlist and alert once per user, whichever route is hit first. */
export function seed(s: UserState) {
  if (s.seeded) return;
  s.wishlist = seedWishlist();
  s.notifications = [seedAlert()];
  s.seeded = true;
}
