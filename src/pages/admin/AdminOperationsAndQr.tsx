import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Printer,
  QrCode,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { GALLERY_CATEGORIES } from '../../../shared/constants';
import { apiRequest } from '../../lib/api';
import { useRestaurant } from '../../context/RestaurantContext';
import type { GalleryImage, RestaurantSettings, TodaysSpecial } from '../../types';

export function AdminTodaysSpecialManager() {
  const { refresh } = useRestaurant();
  const [specials, setSpecials] = useState<TodaysSpecial[]>([]);
  const [dishName, setDishName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('/images/food/hero-biryani-feast.jpg');
  const [originalPrice, setOriginalPrice] = useState('450');
  const [specialPrice, setSpecialPrice] = useState('375');
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
  );
  const [isAvailable, setIsAvailable] = useState(true);
  const [isActive, setIsActive] = useState(true);
  const [msg, setMsg] = useState('');

  const loadSpecials = async () => {
    const res = await apiRequest<{ specials: TodaysSpecial[] }>('/api/admin/specials', {}, true);
    setSpecials(res.specials);
  };

  useEffect(() => {
    void loadSpecials();
  }, []);

  const handleUpload = async (file: File) => {
    const fd = new FormData();
    fd.append('image', file);
    const res = await apiRequest<{ imageUrl: string }>(
      '/api/admin/upload',
      { method: 'POST', body: fd },
      true,
    );
    setImageUrl(res.imageUrl);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest(
      '/api/admin/specials',
      {
        method: 'POST',
        body: JSON.stringify({
          dishName,
          description,
          imageUrl,
          originalPrice: Number(originalPrice),
          specialPrice: Number(specialPrice),
          startDate,
          endDate,
          isAvailable,
          isActive,
        }),
      },
      true,
    );
    setDishName('');
    setDescription('');
    setMsg('Today’s Special saved and synced to homepage!');
    await loadSpecials();
    await refresh();
  };

  const toggleActive = async (sp: TodaysSpecial) => {
    await apiRequest(
      `/api/admin/specials/${sp.id}`,
      {
        method: 'PUT',
        body: JSON.stringify({ isActive: !sp.isActive }),
      },
      true,
    );
    await loadSpecials();
    await refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#33251D]">Today’s Special Editor</h2>
        <p className="text-xs text-[#6B5446]">
          Updates automatically appear on the public homepage without editing code.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#E87524]/20 bg-white p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            placeholder="Special Dish Name *"
            className="rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
          <input
            type="number"
            required
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
            placeholder="Original Price (₹)"
            className="rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
          <input
            type="number"
            required
            value={specialPrice}
            onChange={(e) => setSpecialPrice(e.target.value)}
            placeholder="Special Price (₹)"
            className="rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
        </div>

        <textarea
          rows={2}
          required
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Special offer description..."
          className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
          <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FFF8ED] border border-[#E87524]/30 px-3 py-2 text-xs font-bold text-[#C95719]">
            <Upload className="h-3.5 w-3.5" /> Upload Dish Image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
              }}
            />
          </label>
        </div>

        <div className="flex flex-wrap gap-4 text-xs">
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={isAvailable}
              onChange={(e) => setIsAvailable(e.target.checked)}
              className="accent-[#E87524]"
            />
            Available Today
          </label>
          <label className="inline-flex items-center gap-1.5">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#E87524]"
            />
            Activate Offer Immediately
          </label>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] px-5 py-2.5 text-xs font-bold text-white"
        >
          <Sparkles className="h-3.5 w-3.5" /> Publish Today’s Special
        </button>
      </form>

      <div className="space-y-3">
        {specials.map((sp) => (
          <div
            key={sp.id}
            className="rounded-2xl border border-[#E87524]/20 bg-white p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="flex items-center gap-3">
              <img
                src={sp.imageUrl || '/images/food/hero-biryani-feast.jpg'}
                alt={sp.dishName}
                className="h-14 w-16 rounded-xl object-cover bg-[#33251D]"
              />
              <div>
                <p className="font-bold text-sm text-[#33251D]">{sp.dishName}</p>
                <p className="text-xs text-[#6B5446]">
                  ₹{sp.specialPrice} (was ₹{sp.originalPrice}) • {sp.startDate} to {sp.endDate}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void toggleActive(sp)}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  sp.isActive
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-stone-200 text-stone-700'
                }`}
              >
                {sp.isActive ? 'Active on Homepage' : 'Inactive'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/specials/${sp.id}`, { method: 'DELETE' }, true);
                  await loadSpecials();
                  await refresh();
                }}
                className="p-2 text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminGalleryManager() {
  const { refresh } = useRestaurant();
  const [items, setItems] = useState<GalleryImage[]>([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(GALLERY_CATEGORIES[0]);
  const [caption, setCaption] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isOwnerPhoto, setIsOwnerPhoto] = useState(true);

  const loadGallery = async () => {
    const res = await apiRequest<{ items: GalleryImage[] }>('/api/admin/gallery', {}, true);
    setItems(res.items);
  };

  useEffect(() => {
    void loadGallery();
  }, []);

  const handleUpload = async (file: File) => {
    const fd = new FormData();
    fd.append('image', file);
    const res = await apiRequest<{ imageUrl: string }>(
      '/api/admin/upload',
      { method: 'POST', body: fd },
      true,
    );
    setImageUrl(res.imageUrl);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageUrl) return;
    await apiRequest(
      '/api/admin/gallery',
      {
        method: 'POST',
        body: JSON.stringify({
          title,
          category,
          caption,
          imageUrl,
          isOwnerPhoto,
          isActive: true,
        }),
      },
      true,
    );
    setTitle('');
    setCaption('');
    setImageUrl('');
    await loadGallery();
    await refresh();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#33251D]">Gallery Management</h2>
        <p className="text-xs text-[#6B5446]">
          Upload authentic restaurant interior, exterior, family dining, and dish photographs.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-2xl border border-[#E87524]/20 bg-white p-5 space-y-3"
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Photo Title *"
            className="rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          >
            {GALLERY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#FFF8ED] border border-[#E87524]/30 px-3 py-2 text-xs font-bold text-[#C95719]">
            <Upload className="h-3.5 w-3.5" /> {imageUrl ? 'Photo Ready ✓' : 'Upload Photo *'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f);
              }}
            />
          </label>
        </div>

        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Optional caption..."
          className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
        />

        <label className="inline-flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={isOwnerPhoto}
            onChange={(e) => setIsOwnerPhoto(e.target.checked)}
            className="accent-[#E87524]"
          />
          Actual Restaurant Photograph (uncheck if representative illustration)
        </label>

        <div>
          <button
            type="submit"
            disabled={!imageUrl}
            className="rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] px-5 py-2.5 text-xs font-bold text-white disabled:opacity-50"
          >
            Add Photo to Gallery
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((img) => (
          <div
            key={img.id}
            className="rounded-2xl border border-[#E87524]/20 bg-white overflow-hidden shadow-xs"
          >
            <img src={img.imageUrl} alt={img.title} className="h-40 w-full object-cover" />
            <div className="p-3 flex items-start justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase text-[#C95719]">{img.category}</p>
                <p className="font-bold text-xs text-[#33251D]">{img.title}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/gallery/${img.id}`, { method: 'DELETE' }, true);
                  await loadGallery();
                  await refresh();
                }}
                className="text-red-600 p-1"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminFeedbackManager() {
  const [list, setList] = useState<
    Array<{
      id: number;
      customerName: string;
      phone: string;
      foodRating: number;
      serviceRating: number;
      cleanlinessRating: number;
      overallRating: number;
      comments: string;
      wouldRecommend: boolean;
      isResolved: boolean;
      adminResponse: string;
      isPublicApproved: boolean;
      createdAt: string;
    }>
  >([]);
  const [ratingFilter, setRatingFilter] = useState('all');
  const [replyDraft, setReplyDraft] = useState<Record<number, string>>({});

  const loadFeedback = async () => {
    const q = ratingFilter !== 'all' ? `?rating=${ratingFilter}` : '';
    const res = await apiRequest<{ feedback: typeof list }>(`/api/admin/feedback${q}`, {}, true);
    setList(res.feedback);
  };

  useEffect(() => {
    void loadFeedback();
  }, [ratingFilter]);

  const updateItem = async (id: number, patch: Record<string, unknown>) => {
    await apiRequest(
      `/api/admin/feedback/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
      true,
    );
    await loadFeedback();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#33251D]">Feedback Management</h2>
          <p className="text-xs text-[#6B5446]">
            Private guest feedback is kept confidential unless explicitly approved for public display.
          </p>
        </div>
        <select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          className="rounded-xl border border-[#33251D]/15 bg-white px-3 py-2 text-xs"
        >
          <option value="all">All Ratings</option>
          {[5, 4, 3, 2, 1].map((r) => (
            <option key={r} value={String(r)}>
              {r} Star(s)
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {list.map((fb) => (
          <div
            key={fb.id}
            className="rounded-2xl border border-[#E87524]/20 bg-white p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-bold text-sm text-[#33251D]">
                  {fb.customerName} {fb.phone ? `(+91 ${fb.phone})` : ''}
                </p>
                <p className="text-[11px] text-[#6B5446]">
                  Food {fb.foodRating}/5 • Service {fb.serviceRating}/5 • Cleanliness{' '}
                  {fb.cleanlinessRating}/5 • Recommend: {fb.wouldRecommend ? 'Yes' : 'No'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF8ED] px-3 py-1 text-xs font-bold text-[#C95719]">
                  <Star className="h-3.5 w-3.5 fill-[#E87524] text-[#E87524]" />
                  {fb.overallRating}/5
                </span>
                <button
                  type="button"
                  onClick={() => void updateItem(fb.id, { isResolved: !fb.isResolved })}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold ${
                    fb.isResolved
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  <CheckCircle2 className="h-3 w-3" />
                  {fb.isResolved ? 'Resolved' : 'Mark Resolved'}
                </button>
              </div>
            </div>

            <p className="text-xs text-[#33251D] bg-[#FFF8ED] rounded-xl p-3">{fb.comments}</p>

            <div className="flex flex-wrap gap-2 items-center">
              <input
                type="text"
                value={replyDraft[fb.id] ?? fb.adminResponse ?? ''}
                onChange={(e) => setReplyDraft({ ...replyDraft, [fb.id]: e.target.value })}
                placeholder="Write management response..."
                className="flex-1 min-w-[200px] rounded-xl border border-[#33251D]/15 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  void updateItem(fb.id, {
                    adminResponse: replyDraft[fb.id] ?? fb.adminResponse,
                    isResolved: true,
                  })
                }
                className="rounded-xl bg-[#33251D] px-3.5 py-1.5 text-xs font-bold text-[#FFC857]"
              >
                Save Reply
              </button>
              <button
                type="button"
                onClick={() =>
                  void updateItem(fb.id, { isPublicApproved: !fb.isPublicApproved })
                }
                className="rounded-xl border border-[#E87524]/30 px-3 py-1.5 text-[11px] font-bold text-[#C95719]"
              >
                {fb.isPublicApproved ? 'Publicly Visible ✓' : 'Keep Private'}
              </button>
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <p className="py-8 text-center text-xs text-[#6B5446]">No feedback entries yet.</p>
        )}
      </div>
    </div>
  );
}

export function AdminQrCodeGenerator() {
  const { settings } = useRestaurant();
  const [qrData, setQrData] = useState<{
    menuUrl: string;
    pngDataUrl: string;
    svgString: string;
  } | null>(null);
  const [customUrl, setCustomUrl] = useState(settings.publicSiteUrl);

  const generateQr = async (targetUrl?: string) => {
    const q = targetUrl ? `?url=${encodeURIComponent(targetUrl)}` : '';
    const res = await apiRequest<{ menuUrl: string; pngDataUrl: string; svgString: string }>(
      `/api/public/qr${q}`,
    );
    setQrData(res);
  };

  useEffect(() => {
    void generateQr(settings.publicSiteUrl);
  }, [settings.publicSiteUrl]);

  const downloadPng = () => {
    if (!qrData) return;
    const a = document.createElement('a');
    a.href = qrData.pngDataUrl;
    a.download = 'naidu-gari-menu-qr.png';
    a.click();
  };

  const downloadSvg = () => {
    if (!qrData) return;
    const blob = new Blob([qrData.svgString], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'naidu-gari-menu-qr.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#33251D]">
          Printable QR Code Menu & A4 Poster
        </h2>
        <p className="text-xs text-[#6B5446]">
          Uses your deployed website URL from Website Settings (never a temporary development URL).
        </p>
      </div>

      <div className="flex flex-wrap gap-3 items-center rounded-2xl border border-[#E87524]/20 bg-white p-4">
        <input
          type="url"
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          placeholder="https://naidugarirestaurant.in"
          className="flex-1 min-w-[240px] rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
        />
        <button
          type="button"
          onClick={() => void generateQr(customUrl)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#33251D] px-4 py-2 text-xs font-bold text-[#FFC857]"
        >
          <QrCode className="h-3.5 w-3.5" /> Update QR URL
        </button>
        <button
          type="button"
          onClick={downloadPng}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#E87524] px-4 py-2 text-xs font-bold text-white"
        >
          <Download className="h-3.5 w-3.5" /> Download PNG
        </button>
        <button
          type="button"
          onClick={downloadSvg}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#E87524] px-4 py-2 text-xs font-bold text-[#C95719]"
        >
          <Download className="h-3.5 w-3.5" /> Download SVG
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white"
        >
          <Printer className="h-3.5 w-3.5" /> Print A4 Poster
        </button>
      </div>

      {/* Printable A4 Poster Preview */}
      {qrData && (
        <div
          id="qr-printable-poster"
          className="mx-auto max-w-xl rounded-3xl border-4 border-[#E87524] bg-[#FFF8ED] p-10 text-center shadow-xl space-y-6"
        >
          <div className="space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-[#C95719]">
              Welcome To
            </p>
            <h3 className="font-display text-4xl font-bold text-[#33251D]">{settings.name}</h3>
            <p className="text-xs italic text-[#6B5446]">{settings.tagline}</p>
          </div>

          <div className="mx-auto inline-block rounded-3xl border-2 border-[#FFC857] bg-white p-5 shadow-md">
            <img src={qrData.pngDataUrl} alt="Scan to view menu QR" className="h-64 w-64" />
          </div>

          <div className="space-y-1">
            <p className="font-display text-3xl font-extrabold tracking-wide text-[#C95719]">
              SCAN TO VIEW OUR MENU
            </p>
            <p className="font-mono text-xs text-[#6B5446]">{qrData.menuUrl}</p>
          </div>

          <div className="border-t border-[#E87524]/25 pt-4 text-xs text-[#33251D] space-y-1">
            <p className="font-bold">Phone / WhatsApp: {settings.phone}</p>
            <p>{settings.address}</p>
            <p className="text-[#6B5446]">
              {settings.openingDays} • Lunch: {settings.lunchHours} • Dinner: {settings.dinnerHours}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSettingsManager({
  section,
}: {
  section: 'restaurant' | 'hours' | 'website';
}) {
  const { settings, refresh } = useRestaurant();
  const [form, setForm] = useState<RestaurantSettings>(settings);
  const [savedMsg, setSavedMsg] = useState('');

  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdMsg, setPwdMsg] = useState('');

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    await apiRequest(
      '/api/admin/settings',
      {
        method: 'PUT',
        body: JSON.stringify(form),
      },
      true,
    );
    await refresh();
    setSavedMsg('Settings saved and updated across the live website!');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    try {
      const res = await apiRequest<{ message: string }>(
        '/api/admin/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        },
        true,
      );
      setPwdMsg(res.message);
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      setPwdMsg(err instanceof Error ? err.message : 'Failed to change password.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#33251D]">
          {section === 'restaurant'
            ? 'Restaurant Settings'
            : section === 'hours'
              ? 'Opening Hours'
              : 'Website & Loyalty Settings'}
        </h2>
        <p className="text-xs text-[#6B5446]">
          All publicly listed details are fully editable here by the restaurant owner.
        </p>
      </div>

      {savedMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2 text-xs font-semibold text-emerald-800">
          {savedMsg}
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-[#E87524]/20 bg-white p-6 space-y-4 text-xs"
      >
        {section === 'restaurant' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-bold mb-1">Restaurant Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Phone Number</label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">WhatsApp Number (digits with 91)</label>
                <input
                  type="text"
                  value={form.whatsappNumber}
                  onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                  className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">Approx. Price for Two (₹)</label>
                <input
                  type="number"
                  value={form.approxPriceForTwo}
                  onChange={(e) =>
                    setForm({ ...form, approxPriceForTwo: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold mb-1">Full Address</label>
              <textarea
                rows={2}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>

            <div>
              <label className="block font-bold mb-1">About Us Description</label>
              <textarea
                rows={3}
                value={form.aboutSummary}
                onChange={(e) => setForm({ ...form, aboutSummary: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
          </>
        )}

        {section === 'hours' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold mb-1">Opening Days</label>
              <input
                type="text"
                value={form.openingDays}
                onChange={(e) => setForm({ ...form, openingDays: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Lunch Hours</label>
              <input
                type="text"
                value={form.lunchHours}
                onChange={(e) => setForm({ ...form, lunchHours: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Dinner Hours</label>
              <input
                type="text"
                value={form.dinnerHours}
                onChange={(e) => setForm({ ...form, dinnerHours: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
          </div>
        )}

        {section === 'website' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold mb-1">
                Deployed Public Site URL (Used in QR Code & Sitemap)
              </label>
              <input
                type="url"
                value={form.publicSiteUrl}
                onChange={(e) => setForm({ ...form, publicSiteUrl: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Hero Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Loyalty Meals Target (Default 10)</label>
              <input
                type="number"
                value={form.loyaltyMealsTarget}
                onChange={(e) =>
                  setForm({ ...form, loyaltyMealsTarget: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Birthday Discount (%)</label>
              <input
                type="number"
                value={form.birthdayDiscountPercent}
                onChange={(e) =>
                  setForm({ ...form, birthdayDiscountPercent: Number(e.target.value) })
                }
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Instagram Link (Optional)</label>
              <input
                type="text"
                value={form.socialInstagram}
                onChange={(e) => setForm({ ...form, socialInstagram: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Facebook Link (Optional)</label>
              <input
                type="text"
                value={form.socialFacebook}
                onChange={(e) => setForm({ ...form, socialFacebook: e.target.value })}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          className="rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] px-6 py-2.5 text-xs font-bold text-white"
        >
          Save Changes
        </button>
      </form>

      {section === 'website' && (
        <form
          onSubmit={handlePasswordChange}
          className="rounded-2xl border border-[#E87524]/20 bg-white p-6 space-y-3 text-xs"
        >
          <h3 className="font-display text-xl font-bold text-[#33251D]">Change Admin Password</h3>
          {pwdMsg && <p className="font-semibold text-[#C95719]">{pwdMsg}</p>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current Password"
              className="rounded-xl border border-[#33251D]/15 px-3 py-2"
            />
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New Password (min 8 chars)"
              className="rounded-xl border border-[#33251D]/15 px-3 py-2"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-[#33251D] px-5 py-2 text-xs font-bold text-[#FFC857]"
          >
            Update Password
          </button>
        </form>
      )}
    </div>
  );
}
