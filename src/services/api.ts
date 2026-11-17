import type { WishlistItem, NotificationAlert, ScannedProductComparison, Product, ProductCategory } from '../types';

const USER_KEY = 'skinora_user_id';

// Anonymous per-browser id; scopes server data, it is not authentication.
export function getUserId(): string {
  try {
    let id = localStorage.getItem(USER_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(USER_KEY, id);
    }
    return id;
  } catch {
    return '00000000-0000-4000-8000-000000000000';
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: { 'content-type': 'application/json', 'x-user-id': getUserId(), ...init.headers },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body?.error || `Request failed (${res.status})`);
  return body as T;
}

const json = (method: string, data: unknown): RequestInit => ({ method, body: JSON.stringify(data) });

export const fetchWishlist = () => api<WishlistItem[]>('/api/wishlist');
export const putWishlist = (productId: string, targetAlertPrice?: number) =>
  api<WishlistItem[]>(`/api/wishlist/${encodeURIComponent(productId)}`, json('PUT', { targetAlertPrice }));
export const deleteWishlist = (productId: string) =>
  api<WishlistItem[]>(`/api/wishlist/${encodeURIComponent(productId)}`, { method: 'DELETE' });
export const fetchNotifications = () => api<NotificationAlert[]>('/api/notifications');
export const simulateAlert = (productId?: string) =>
  api<NotificationAlert>('/api/notifications/simulate', json('POST', { productId }));
export const dismissAlert = (id: string) =>
  api<NotificationAlert[]>(`/api/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const scanProduct = (query: string) =>
  api<ScannedProductComparison>('/api/scan', json('POST', { query }));
export const askAdvisor = (input: { skinType: string; concerns: string[]; prompt?: string }) =>
  api<{ summary: string; productIds: string[] }>('/api/advisor', json('POST', input));
export const fetchCatalog = ({ page, category, q }: { page: number; category?: ProductCategory; q?: string }) => {
  const params = new URLSearchParams({ page: String(page) });
  if (category) params.set('category', category);
  if (q) params.set('q', q);
  return api<{ items: Product[]; page: number; hasMore: boolean; degraded?: boolean }>(`/api/catalog?${params}`);
};
