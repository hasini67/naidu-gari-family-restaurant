import { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, ShoppingBag, SlidersHorizontal, Info, QrCode } from 'lucide-react';
import { CATEGORY_PHOTO_MAP } from '../../shared/constants';
import { apiRequest } from '../lib/api';
import type { MenuCategory, MenuItem } from '../types';
import FoodCard from '../components/FoodCard';
import { useCart } from '../context/CartContext';

export default function MenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = searchParams.get('category') || 'all';

  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCat);
  const [search, setSearch] = useState('');
  const [vegFilter, setVegFilter] = useState<'all' | 'veg' | 'nonveg'>('all');
  const [showUnavailable, setShowUnavailable] = useState(false);

  const { totalItems, subtotal, setDrawerOpen } = useCart();

  useEffect(() => {
    const loadMenu = async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ categories: MenuCategory[]; items: MenuItem[] }>(
          '/api/public/menu?availableOnly=false',
        );
        setCategories(res.categories);
        setItems(res.items);
      } catch (err) {
        console.error('Failed to load menu:', err);
      } finally {
        setLoading(false);
      }
    };
    void loadMenu();
  }, []);

  const catNameById = useMemo(
    () => new Map(categories.map((c) => [c.id, c.name])),
    [categories],
  );

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (!showUnavailable && !item.isAvailable) return false;
      if (selectedCategory !== 'all' && String(item.categoryId) !== selectedCategory) return false;
      if (vegFilter === 'veg' && !item.isVeg) return false;
      if (vegFilter === 'nonveg' && item.isVeg) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !item.name.toLowerCase().includes(q) &&
          !item.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [items, selectedCategory, vegFilter, search, showUnavailable]);

  const handleCategorySelect = (catId: string) => {
    setSelectedCategory(catId);
    if (catId === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', catId);
    }
    setSearchParams(searchParams, { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED] pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#33251D] to-[#4A2512] py-12 text-[#FFF8ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC857]/20 px-3 py-1 text-xs font-bold text-[#FFC857]">
                <QrCode className="h-3.5 w-3.5" />
                Digital Restaurant Menu
              </span>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white">
                Our Menu
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-[#FFF8ED]/80">
                18 curated categories spanning Andhra Specialities, Biryanis, Starters, Seafood, Indian Curries, Breads, Fried Rice, and Noodles.
              </p>
            </div>

            {totalItems > 0 && (
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#E87524] px-5 py-3 text-sm font-bold text-white shadow-lg hover:bg-[#C95719] self-start md:self-auto"
              >
                <ShoppingBag className="h-4 w-4" />
                {totalItems} Item(s) • ₹{subtotal} — View Cart
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 space-y-6">
        {/* Verification Notice */}
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
          <p>
            <strong>Menu Notice:</strong> Items labeled <em>“Sample listing price — subject to owner verification”</em> reflect publicly listed sample dishes. The restaurant owner can add the complete menu (~182 listed dishes) and verify prices anytime from the{' '}
            <Link to="/admin" className="font-bold underline">
              Admin Dashboard
            </Link>
            .
          </p>
        </div>

        {/* Visual Category Photography Strip across all 18 categories */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#33251D]">
              Browse All 18 Menu Categories
            </h2>
            {selectedCategory !== 'all' && (
              <button
                type="button"
                onClick={() => handleCategorySelect('all')}
                className="text-xs font-bold text-[#C95719] hover:underline"
              >
                Show All Categories
              </button>
            )}
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {categories.map((cat) => {
              const isSelected = selectedCategory === String(cat.id);
              const photoUrl =
                CATEGORY_PHOTO_MAP[cat.name] || '/images/food/hero-biryani-feast.jpg';
              const catCount = items.filter((i) => i.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(isSelected ? 'all' : String(cat.id))}
                  className={`group relative w-36 shrink-0 overflow-hidden rounded-2xl border text-left transition-all ${
                    isSelected
                      ? 'border-[#E87524] ring-2 ring-[#E87524] shadow-md'
                      : 'border-[#E87524]/20 hover:border-[#E87524]'
                  }`}
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#24150E]">
                    <img
                      src={photoUrl}
                      alt={cat.name}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <div className="bg-[#FFFDF8] p-2">
                    <p className="truncate text-xs font-bold text-[#33251D]">{cat.name}</p>
                    <p className="text-[10px] text-[#6B5446]">
                      {catCount > 0 ? `${catCount} dish(es)` : 'Owner editable'}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="rounded-2xl border border-[#E87524]/20 bg-[#FFFDF8] p-4 shadow-card space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 items-center">
            <div className="md:col-span-6 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5446]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Chicken 65, Apollo Fish, Paneer, Biryani..."
                className="w-full rounded-xl border border-[#33251D]/15 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
              />
            </div>

            <div className="md:col-span-4 flex flex-wrap gap-2">
              {(['all', 'veg', 'nonveg'] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setVegFilter(type)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                    vegFilter === type
                      ? 'bg-[#33251D] text-[#FFC857]'
                      : 'bg-[#FFF8ED] text-[#33251D] border border-[#E87524]/20 hover:border-[#E87524]'
                  }`}
                >
                  {type === 'all' ? 'All Dishes' : type === 'veg' ? 'Pure Veg' : 'Non-Veg / Seafood'}
                </button>
              ))}
            </div>

            <div className="md:col-span-2 flex items-center justify-end">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B5446] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showUnavailable}
                  onChange={(e) => setShowUnavailable(e.target.checked)}
                  className="rounded accent-[#E87524]"
                />
                Show Sold Out
              </label>
            </div>
          </div>

          {/* 18 Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <SlidersHorizontal className="h-4 w-4 text-[#C95719] shrink-0" />
            <button
              type="button"
              onClick={() => handleCategorySelect('all')}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                selectedCategory === 'all'
                  ? 'bg-[#E87524] text-white'
                  : 'bg-[#FFF8ED] text-[#33251D] border border-[#E87524]/20 hover:border-[#E87524]'
              }`}
            >
              All Categories ({items.length})
            </button>
            {categories.map((cat) => {
              const catCount = items.filter((i) => i.categoryId === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(String(cat.id))}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    selectedCategory === String(cat.id)
                      ? 'bg-[#E87524] text-white'
                      : 'bg-[#FFF8ED] text-[#33251D] border border-[#E87524]/20 hover:border-[#E87524]'
                  }`}
                >
                  {cat.name} ({catCount})
                </button>
              );
            })}
          </div>
        </div>

        {/* Dishes Grid */}
        {loading ? (
          <div className="py-20 text-center text-sm text-[#6B5446]">Loading menu dishes...</div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-[#E87524]/20 bg-white p-12 text-center space-y-3">
            <p className="font-display text-2xl font-bold text-[#33251D]">
              No dishes found in this view
            </p>
            <p className="text-sm text-[#6B5446] max-w-md mx-auto">
              Try clearing your search filter, or add dishes to this category from the Admin Dashboard.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setVegFilter('all');
                handleCategorySelect('all');
              }}
              className="rounded-full bg-[#E87524] px-5 py-2 text-xs font-bold text-white"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredItems.map((item) => (
              <FoodCard
                key={item.id}
                item={item}
                categoryName={catNameById.get(item.categoryId)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
