import React from 'react';
import { Product } from '../types';

interface PriceStripProps {
  offers: Product['offers'];
  size?: 'sm' | 'lg';
}

export const PriceStrip: React.FC<PriceStripProps> = ({ offers, size = 'sm' }) => {
  const inStock = offers.filter((o) => o.inStock);
  const lowest = inStock.length ? Math.min(...inStock.map((o) => o.price)) : null;
  const pad = size === 'lg' ? 'px-3 py-3' : 'px-2 py-2';
  const priceCls = size === 'lg' ? 'text-lg' : 'text-sm';

  return (
    <ul
      className="grid gap-px overflow-hidden rounded-lg bg-stone-300 border border-stone-300"
      style={{ gridTemplateColumns: `repeat(${Math.min(offers.length, 4)}, minmax(0, 1fr))` }}
      aria-label="Price at each store"
    >
      {offers.map((o) => {
        const isLowest = o.inStock && o.price === lowest;
        return (
          <li
            key={o.storeName}
            className={`${pad} flex flex-col gap-0.5 min-w-0 ${
              isLowest
                ? 'bg-emerald-400 text-stone-950 strip-pop'
                : o.inStock
                ? 'bg-white text-stone-700'
                : 'bg-stone-100 text-stone-400'
            }`}
          >
            <span className="text-[11px] font-medium truncate">{o.storeName}</span>
            <span className={`font-mono tabular-nums font-semibold ${priceCls} ${o.inStock ? '' : 'line-through'}`}>
              {o.inStock ? `₹${o.price}` : 'Out'}
            </span>
            {isLowest && <span className="text-[10px] font-semibold uppercase tracking-wide">Lowest</span>}
          </li>
        );
      })}
    </ul>
  );
};
