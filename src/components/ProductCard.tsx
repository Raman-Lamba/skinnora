import React from 'react';
import { Heart, Star, Camera } from 'lucide-react';
import { Product } from '../types';
import { PriceStrip } from './PriceStrip';
import { displayTitle, displayBrand } from '../utils/display';

interface ProductCardProps {
  product: Product;
  onSelect: (product: Product) => void;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onOpenVirtualTryOn?: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onSelect,
  isWishlisted,
  onToggleWishlist,
  onOpenVirtualTryOn,
}) => {
  // Find in-stock offers and lowest offer
  const inStockOffers = product.offers.filter((o) => o.inStock);
  const lowestOffer = inStockOffers.length > 0
    ? inStockOffers.reduce((min, o) => (o.price < min.price ? o : min), inStockOffers[0])
    : product.offers[0];

  const highestOffer = inStockOffers.length > 0
    ? inStockOffers.reduce((max, o) => (o.price > max.price ? o : max), inStockOffers[0])
    : product.offers[0];

  const maxSavings = highestOffer ? highestOffer.price - lowestOffer.price : 0;
  const title = displayTitle(product.title);
  const brand = displayBrand(product);
  const canTryOn =
    (product.shadeOptions || product.category === 'Lipsticks' || product.category === 'Makeup') &&
    onOpenVirtualTryOn;

  return (
    <div className="bg-white rounded-xl border border-stone-200 hover:border-rose-400 transition-colors flex flex-col overflow-hidden">
      <div className="relative w-full aspect-4/3 bg-stone-100 overflow-hidden flex items-center justify-center p-4">
        <img
          src={product.imageURL}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            if (product.secondaryImageURL && e.currentTarget.src !== product.secondaryImageURL) {
              e.currentTarget.src = product.secondaryImageURL;
            }
          }}
          className="w-full h-full object-contain mix-blend-multiply"
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(product.id);
          }}
          className="absolute top-3 right-3 p-2 rounded-full bg-white border border-stone-200 text-stone-500 hover:text-rose-600 transition-colors"
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist and set alert'}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-rose-600 text-rose-600' : ''}`} />
        </button>
      </div>

      <div className="p-4 flex flex-col flex-grow gap-3">
        <div className="flex flex-col gap-1.5">
          {brand && <span className="text-xs font-semibold text-rose-700">{brand}</span>}
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="text-left font-serif text-base font-semibold text-stone-900 line-clamp-2 hover:text-rose-700 transition-colors"
            title={title}
          >
            {title}
          </button>
          <div className="flex items-center gap-1.5 text-xs text-stone-600">
            {product.rating > 0 && (
              <>
                <Star className="w-3.5 h-3.5 fill-emerald-400 text-emerald-400" />
                <span className="font-medium">{product.rating}</span>
                <span className="text-stone-500">({product.reviewsCount})</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span className="truncate">{product.skinType.slice(0, 2).join(' · ')}</span>
            {product.volume && (
              <span className="font-mono text-xs text-stone-500 ml-auto shrink-0">{product.volume}</span>
            )}
          </div>
        </div>

        <div className="mt-auto flex flex-col gap-2">
          <PriceStrip offers={product.offers} />
          {maxSavings > 0 && (
            <p className="text-xs text-emerald-800">Save up to ₹{maxSavings} vs the dearest store</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSelect(product)}
            className="flex-1 py-2 px-3 text-sm font-semibold bg-rose-700 text-white hover:bg-rose-800 rounded-lg transition-colors"
          >
            Compare details
          </button>
          {canTryOn && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenVirtualTryOn!(product);
              }}
              className="py-2 px-3 text-sm font-semibold border border-stone-300 text-stone-800 hover:bg-stone-100 rounded-lg transition-colors flex items-center gap-1.5 shrink-0"
              title="Analyse your face in Face Studio"
            >
              <Camera className="w-4 h-4" />
              <span>Style it</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
