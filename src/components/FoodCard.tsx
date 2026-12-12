import { Minus, Plus, ShoppingBag, Sparkles } from 'lucide-react';
import { CATEGORY_PHOTO_MAP } from '../../shared/constants';
import type { MenuItem } from '../types';
import { useCart } from '../context/CartContext';

interface FoodCardProps {
  item: MenuItem;
  categoryName?: string;
}

export default function FoodCard({ item, categoryName }: FoodCardProps) {
  const { items, addItem, updateQuantity } = useCart();
  const cartEntry = items.find((i) => i.menuItem.id === item.id);

  const resolvedImage =
    item.imageUrl && !item.imageUrl.endsWith('.svg')
      ? item.imageUrl
      : (categoryName && CATEGORY_PHOTO_MAP[categoryName]) || '/images/food/hero-biryani-feast.jpg';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E87524]/15 bg-[#FFFDF8] shadow-card hover:shadow-warm hover:-translate-y-1 transition-all duration-300">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#24150E]">
        <img
          src={resolvedImage}
          alt={item.name}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/55 to-transparent" />

        {/* Veg / Non-Veg + Special Offer Badges */}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow-sm backdrop-blur-xs ${
              item.isVeg
                ? 'bg-white/95 text-emerald-800 border border-emerald-600/30'
                : 'bg-white/95 text-red-800 border border-red-600/30'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-red-600'}`}
            />
            {item.isVeg ? 'Veg' : 'Non-Veg'}
          </span>

          {item.isSpecialOffer && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFC857] px-2.5 py-0.5 text-[11px] font-bold text-[#33251D] shadow-sm">
              <Sparkles className="h-3 w-3" />
              {item.specialOfferLabel || 'Special Offer'}
            </span>
          )}
        </div>

        {/* Floating Price Pill */}
        <span className="absolute bottom-3 right-3 rounded-xl bg-[#33251D]/90 px-3 py-1 text-sm font-extrabold text-[#FFC857] shadow backdrop-blur-xs">
          ₹{item.price}
        </span>

        {!item.isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60">
            <span className="rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#33251D]">
              Currently Unavailable
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
        <div>
          {categoryName && (
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#C95719]">
              {categoryName}
            </p>
          )}
          <h3 className="mt-0.5 font-display text-2xl font-bold text-[#33251D] leading-snug">
            {item.name}
          </h3>

          <p className="mt-1.5 text-xs leading-relaxed text-[#6B5446] line-clamp-2">
            {item.description || 'Prepared fresh with authentic spices and quality ingredients.'}
          </p>

          {item.isSampleUnverified && (
            <p className="mt-2 inline-block rounded-md bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-medium text-amber-800">
              Sample listing price — subject to owner verification
            </p>
          )}
        </div>

        <div className="pt-1">
          {!item.isAvailable ? (
            <button
              type="button"
              disabled
              className="w-full rounded-xl bg-stone-200 py-2.5 text-xs font-bold text-stone-500 cursor-not-allowed"
            >
              Unavailable
            </button>
          ) : cartEntry ? (
            <div className="flex items-center justify-between rounded-xl border border-[#E87524] bg-[#FFF8ED] px-3 py-1.5">
              <button
                type="button"
                onClick={() => updateQuantity(item.id, cartEntry.quantity - 1)}
                className="rounded-lg p-1 text-[#C95719] hover:bg-[#E87524]/15"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="text-sm font-bold text-[#33251D]">
                {cartEntry.quantity} in cart
              </span>
              <button
                type="button"
                onClick={() => updateQuantity(item.id, cartEntry.quantity + 1)}
                className="rounded-lg p-1 text-[#C95719] hover:bg-[#E87524]/15"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => addItem(item, 1)}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] py-2.5 text-xs font-bold text-white shadow-sm hover:brightness-105 transition"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Add to Cart
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
