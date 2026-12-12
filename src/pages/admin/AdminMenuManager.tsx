import React, { useEffect, useState } from 'react';
import { Check, Edit3, Plus, Search, Trash2, Upload } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import type { MenuCategory, MenuItem } from '../../types';

export default function AdminMenuManager() {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [msg, setMsg] = useState('');

  // Form state for add/edit dish
  const [editingId, setEditingId] = useState<number | null>(null);
  const [categoryId, setCategoryId] = useState<number>(1);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('250');
  const [isVeg, setIsVeg] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [isPopular, setIsPopular] = useState(false);
  const [isSpecialOffer, setIsSpecialOffer] = useState(false);
  const [specialOfferLabel, setSpecialOfferLabel] = useState('');
  const [isSampleUnverified, setIsSampleUnverified] = useState(false);
  const [imageUrl, setImageUrl] = useState('');

  // Bulk import text (CSV lines: Category,Name,Price,Veg/NonVeg,Description)
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ categories: MenuCategory[]; items: MenuItem[] }>(
        '/api/admin/menu',
        {},
        true,
      );
      setCategories(res.categories);
      setItems(res.items);
      if (res.categories.length > 0 && !editingId) {
        setCategoryId(res.categories[0].id);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setPrice('250');
    setIsVeg(true);
    setIsAvailable(true);
    setIsPopular(false);
    setIsSpecialOffer(false);
    setSpecialOfferLabel('');
    setIsSampleUnverified(false);
    setImageUrl('');
  };

  const handleImageUpload = async (file: File) => {
    const fd = new FormData();
    fd.append('image', file);
    const res = await apiRequest<{ imageUrl: string }>(
      '/api/admin/upload',
      { method: 'POST', body: fd },
      true,
    );
    setImageUrl(res.imageUrl);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    const payload = {
      categoryId: Number(categoryId),
      name,
      description,
      price: Number(price),
      isVeg,
      isAvailable,
      isPopular,
      isSpecialOffer,
      specialOfferLabel,
      isSampleUnverified,
      imageUrl,
      isRepresentativeImage: false,
    };

    if (editingId) {
      await apiRequest(`/api/admin/menu/items/${editingId}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }, true);
      setMsg('Dish updated successfully.');
    } else {
      await apiRequest('/api/admin/menu/items', {
        method: 'POST',
        body: JSON.stringify(payload),
      }, true);
      setMsg('Dish added to menu.');
    }
    resetForm();
    await loadData();
  };

  const startEdit = (item: MenuItem) => {
    setEditingId(item.id);
    setCategoryId(item.categoryId);
    setName(item.name);
    setDescription(item.description);
    setPrice(String(item.price));
    setIsVeg(item.isVeg);
    setIsAvailable(item.isAvailable);
    setIsPopular(item.isPopular);
    setIsSpecialOffer(item.isSpecialOffer);
    setSpecialOfferLabel(item.specialOfferLabel);
    setIsSampleUnverified(item.isSampleUnverified);
    setImageUrl(item.imageUrl);
  };

  const toggleAvailability = async (item: MenuItem) => {
    await apiRequest(`/api/admin/menu/items/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isAvailable: !item.isAvailable }),
    }, true);
    await loadData();
  };

  const verifySamplePrice = async (item: MenuItem) => {
    await apiRequest(`/api/admin/menu/items/${item.id}`, {
      method: 'PUT',
      body: JSON.stringify({ isSampleUnverified: false }),
    }, true);
    await loadData();
  };

  const deleteItem = async (id: number) => {
    await apiRequest(`/api/admin/menu/items/${id}`, { method: 'DELETE' }, true);
    await loadData();
  };

  const handleBulkImport = async () => {
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const parsedItems = lines.map((line) => {
      const [cat, dishName, dishPrice, vegTag, ...descParts] = line.split(',').map((s) => s.trim());
      return {
        categoryName: cat,
        name: dishName,
        price: Number(dishPrice) || 100,
        isVeg: (vegTag || 'veg').toLowerCase() !== 'nonveg',
        description: descParts.join(', '),
      };
    });

    const res = await apiRequest<{ insertedCount: number; skipped: string[] }>(
      '/api/admin/menu/items/bulk',
      {
        method: 'POST',
        body: JSON.stringify({ items: parsedItems }),
      },
      true,
    );
    setMsg(
      `Bulk imported ${res.insertedCount} dish(es).${
        res.skipped.length ? ` Skipped: ${res.skipped.join(', ')}` : ''
      }`,
    );
    setBulkText('');
    setShowBulk(false);
    await loadData();
  };

  const catMap = new Map(categories.map((c) => [c.id, c.name]));
  const filtered = items.filter((i) => {
    if (catFilter !== 'all' && String(i.categoryId) !== catFilter) return false;
    if (search.trim() && !i.name.toLowerCase().includes(search.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#33251D]">Menu Management</h2>
          <p className="text-xs text-[#6B5446]">
            Manage all 18 categories and add your full restaurant menu (~182 listed dishes).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowBulk(!showBulk)}
          className="rounded-xl border border-[#E87524] px-4 py-2 text-xs font-bold text-[#C95719] hover:bg-[#FFF8ED]"
        >
          {showBulk ? 'Close Bulk Importer' : 'Bulk CSV Import (~182 Dishes Helper)'}
        </button>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      {showBulk && (
        <div className="rounded-2xl border border-[#E87524]/25 bg-white p-5 space-y-3">
          <p className="text-xs font-bold text-[#33251D]">
            Paste one dish per line: <code>Category,Dish Name,Price,veg|nonveg,Optional Description</code>
          </p>
          <textarea
            rows={5}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            placeholder="Non-Veg Biryani,Chicken Dum Biryani,320,nonveg,Authentic Andhra style dum biryani&#10;Indian Breads,Butter Naan,60,veg,Soft tandoori naan brushed with butter"
            className="w-full rounded-xl border border-[#33251D]/15 p-3 text-xs font-mono"
          />
          <button
            type="button"
            onClick={handleBulkImport}
            className="rounded-xl bg-[#33251D] px-5 py-2 text-xs font-bold text-[#FFC857]"
          >
            Import Dishes
          </button>
        </div>
      )}

      {/* Add / Edit Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[#E87524]/20 bg-white p-5 shadow-xs space-y-4"
      >
        <h3 className="font-display text-xl font-bold text-[#33251D]">
          {editingId ? 'Edit Dish' : 'Add New Dish'}
        </h3>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Category *</label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
              className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Dish Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chicken Dum Biryani"
              className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Price (₹) *</label>
            <input
              type="number"
              required
              min={1}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Type</label>
            <select
              value={isVeg ? 'veg' : 'nonveg'}
              onChange={(e) => setIsVeg(e.target.value === 'veg')}
              className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
            >
              <option value="veg">Vegetarian</option>
              <option value="nonveg">Non-Vegetarian / Seafood</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div>
            <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Description</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short appetizing description..."
              className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-[11px] font-bold text-[#6B5446] mb-1">
                Image URL or Upload
              </label>
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/uploads/... or upload file"
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
              />
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#FFF8ED] border border-[#E87524]/30 px-3 py-2 text-xs font-bold text-[#C95719]">
              <Upload className="h-3.5 w-3.5" />
              Upload
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) void handleImageUpload(f);
                }}
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="accent-[#E87524]"
            />
            Available
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isPopular}
              onChange={(e) => setIsPopular(e.target.checked)}
              className="accent-[#E87524]"
            />
            Show in Popular Dishes
          </label>
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isSpecialOffer}
              onChange={(e) => setIsSpecialOffer(e.target.checked)}
              className="accent-[#E87524]"
            />
            Special Offer Badge
          </label>
          {isSpecialOffer && (
            <input
              type="text"
              value={specialOfferLabel}
              onChange={(e) => setSpecialOfferLabel(e.target.value)}
              placeholder="Badge text (e.g. Chef Pick)"
              className="rounded-lg border border-[#33251D]/15 px-2.5 py-1 text-xs"
            />
          )}
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] px-5 py-2.5 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            {editingId ? 'Save Dish Changes' : 'Add Dish'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-stone-300 px-4 py-2.5 text-xs font-bold text-[#6B5446]"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {/* Dish List */}
      <div className="rounded-2xl border border-[#E87524]/20 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5446]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dishes..."
              className="w-full rounded-xl border border-[#33251D]/15 pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          >
            <option value="all">All Categories ({items.length})</option>
            {categories.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <p className="text-xs text-[#6B5446]">Loading menu items...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E87524]/15 text-[#6B5446]">
                <tr>
                  <th className="py-2 pr-3">Dish</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Price</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E87524]/10">
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="py-2.5 pr-3">
                      <p className="font-bold text-[#33251D]">{item.name}</p>
                      <div className="flex flex-wrap gap-1 mt-0.5">
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            item.isVeg
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {item.isVeg ? 'Veg' : 'Non-Veg'}
                        </span>
                        {item.isSampleUnverified && (
                          <button
                            type="button"
                            onClick={() => void verifySamplePrice(item)}
                            className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-emerald-100 hover:text-emerald-900"
                            title="Click to mark price as verified by owner"
                          >
                            <Check className="h-2.5 w-2.5" />
                            Unverified Sample — Mark Verified
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-[#6B5446]">
                      {catMap.get(item.categoryId) || '-'}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-[#C95719]">₹{item.price}</td>
                    <td className="py-2.5 pr-3">
                      <button
                        type="button"
                        onClick={() => void toggleAvailability(item)}
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          item.isAvailable
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-stone-200 text-stone-700'
                        }`}
                      >
                        {item.isAvailable ? 'Available' : 'Unavailable'}
                      </button>
                    </td>
                    <td className="py-2.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2 py-1 text-[11px] font-semibold hover:border-[#E87524]"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteItem(item.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
