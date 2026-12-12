import { useEffect, useState } from 'react';
import { Camera, Info, X } from 'lucide-react';
import { GALLERY_CATEGORIES } from '../../shared/constants';
import { apiRequest } from '../lib/api';
import type { GalleryImage } from '../types';

export default function GalleryPage() {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [loading, setLoading] = useState(true);
  const [lightbox, setLightbox] = useState<GalleryImage | null>(null);

  useEffect(() => {
    const loadGallery = async () => {
      setLoading(true);
      try {
        const res = await apiRequest<{ items: GalleryImage[] }>('/api/public/gallery');
        setImages(res.items);
      } catch (err) {
        console.error('Failed to load gallery:', err);
      } finally {
        setLoading(false);
      }
    };
    void loadGallery();
  }, []);

  const filtered =
    selectedCategory === 'All'
      ? images
      : images.filter((img) => img.category === selectedCategory);

  return (
    <div className="min-h-screen bg-[#FFF8ED] pb-20">
      <div className="bg-gradient-to-r from-[#33251D] to-[#4A2512] py-12 text-[#FFF8ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC857]/20 px-3 py-1 text-xs font-bold text-[#FFC857]">
            <Camera className="h-3.5 w-3.5" />
            Photo Gallery
          </span>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white">
            Food & Restaurant Gallery
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#FFF8ED]/80">
            Explore our biryani, chicken starters, seafood, vegetarian specialities, and restaurant spaces.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 space-y-6">
        <div className="flex items-start gap-3 rounded-2xl border border-[#E87524]/25 bg-white p-4 text-xs text-[#6B5446]">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#E87524]" />
          <p>
            <strong>Authenticity Commitment:</strong> Owner-uploaded photographs are marked as <em>Actual Restaurant Photo</em>. Initial placeholder visuals are clearly labeled as <em>Representative Visual</em> until replaced by the restaurant owner in the Admin Dashboard.
          </p>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap gap-2">
          {['All', ...GALLERY_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                selectedCategory === cat
                  ? 'bg-[#E87524] text-white shadow'
                  : 'bg-white text-[#33251D] border border-[#E87524]/20 hover:border-[#E87524]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-[#6B5446]">Loading gallery...</div>
        ) : filtered.length === 0 ? (
          <div className="rounded-3xl border border-[#E87524]/20 bg-white p-12 text-center space-y-2">
            <Camera className="mx-auto h-10 w-10 text-[#E87524]/50" />
            <p className="font-display text-2xl font-bold text-[#33251D]">
              No photos in “{selectedCategory}” yet
            </p>
            <p className="text-sm text-[#6B5446]">
              The restaurant owner can upload real photos for this category from the Admin Gallery Manager.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((img) => (
              <button
                key={img.id}
                type="button"
                onClick={() => setLightbox(img)}
                className="group text-left overflow-hidden rounded-2xl border border-[#E87524]/20 bg-white shadow-card hover:shadow-warm transition"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#33251D]">
                  <img
                    src={img.imageUrl}
                    alt={img.title}
                    loading="lazy"
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span
                    className={`absolute top-3 left-3 rounded-full px-2.5 py-0.5 text-[11px] font-bold shadow ${
                      img.isOwnerPhoto
                        ? 'bg-emerald-600 text-white'
                        : 'bg-black/70 text-[#FFC857]'
                    }`}
                  >
                    {img.isOwnerPhoto ? 'Actual Restaurant Photo' : 'Representative Visual'}
                  </span>
                </div>
                <div className="p-4">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#C95719]">
                    {img.category}
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#33251D] mt-0.5">
                    {img.title}
                  </h3>
                  {img.caption && <p className="mt-1 text-xs text-[#6B5446]">{img.caption}</p>}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative max-w-3xl w-full overflow-hidden rounded-3xl bg-[#FFFDF8] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={lightbox.imageUrl}
              alt={lightbox.title}
              className="max-h-[70vh] w-full object-contain bg-[#24150E]"
            />
            <div className="p-5">
              <span className="text-xs font-bold uppercase tracking-wider text-[#C95719]">
                {lightbox.category} •{' '}
                {lightbox.isOwnerPhoto ? 'Actual Restaurant Photo' : 'Representative Visual'}
              </span>
              <h3 className="font-display text-2xl font-bold text-[#33251D] mt-1">
                {lightbox.title}
              </h3>
              {lightbox.caption && (
                <p className="mt-1 text-sm text-[#6B5446]">{lightbox.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
