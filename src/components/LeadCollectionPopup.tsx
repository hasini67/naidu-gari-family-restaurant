import React, { useEffect, useState } from 'react';
import { Gift, Sparkles, X, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../lib/api';

const STORAGE_KEY = 'ng_foodie_popup_status_v1';

export default function LeadCollectionPopup() {
  const [visible, setVisible] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [birthday, setBirthday] = useState('');
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [couponCode, setCouponCode] = useState('');

  useEffect(() => {
    const status = localStorage.getItem(STORAGE_KEY);
    if (status === 'registered' || status === 'dismissed') {
      return;
    }

    let triggered = false;
    const openOnce = () => {
      if (!triggered) {
        triggered = true;
        setVisible(true);
      }
    };

    const timer = window.setTimeout(openOnce, 10000);

    const onScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 0 && window.scrollY / docHeight >= 0.5) {
        openOnce();
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const handleClose = (later = false) => {
    setVisible(false);
    if (later) {
      // Allow showing again on future visit if they chose "Register Later"
      sessionStorage.setItem(STORAGE_KEY, 'later');
      localStorage.setItem(STORAGE_KEY, 'dismissed');
    } else {
      localStorage.setItem(STORAGE_KEY, 'dismissed');
    }
  };

  const handleRegisterLater = () => {
    setVisible(false);
    // Keep localStorage clear so they can still register on another page/visit,
    // only suppress for the current browser session
    sessionStorage.setItem(STORAGE_KEY, 'later');
  };

  useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY) === 'later') {
      setVisible(false);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        message: string;
        birthdayCoupon?: { couponCode: string; discountPercent: number } | null;
      }>('/api/public/leads', {
        method: 'POST',
        body: JSON.stringify({
          name,
          phone,
          birthday: birthday || null,
          whatsappConsent,
          source: 'popup',
        }),
      });
      setSuccessMsg(res.message);
      if (res.birthdayCoupon?.couponCode) {
        setCouponCode(res.birthdayCoupon.couponCode);
      }
      localStorage.setItem(STORAGE_KEY, 'registered');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register right now.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible || sessionStorage.getItem(STORAGE_KEY) === 'later') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#FFC857]/40 bg-[#FFFDF8] shadow-2xl">
        {/* Top Decorative Header */}
        <div className="bg-gradient-to-r from-[#E87524] to-[#C95719] px-6 py-5 text-white">
          <button
            type="button"
            onClick={() => handleClose(false)}
            aria-label="Close popup"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-1.5 text-white hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC857] px-3 py-0.5 text-xs font-bold text-[#33251D] mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            Exclusive Family Perks
          </div>
          <h3 className="font-display text-3xl font-bold leading-tight">Join Our Foodie Family!</h3>
          <p className="mt-1 text-xs text-white/90">
            Get exclusive restaurant offers, festival wishes and special discounts directly on WhatsApp.
          </p>
        </div>

        <div className="p-6">
          {successMsg ? (
            <div className="text-center space-y-4 py-2">
              <CheckCircle2 className="mx-auto h-12 w-12 text-[#1F7A44]" />
              <h4 className="font-display text-2xl font-bold text-[#33251D]">Registration Confirmed!</h4>
              <p className="text-sm text-[#6B5446]">{successMsg}</p>
              {couponCode && (
                <div className="rounded-xl border border-dashed border-[#E87524] bg-[#FFF8ED] p-3 text-xs">
                  <p className="font-bold text-[#C95719]">Birthday Coupon Unlocked!</p>
                  <p className="mt-1 font-mono text-base font-bold text-[#33251D]">{couponCode}</p>
                </div>
              )}
              <button
                type="button"
                onClick={() => setVisible(false)}
                className="w-full rounded-xl bg-[#33251D] py-2.5 text-sm font-bold text-white hover:bg-[#33251D]/90"
              >
                Explore Menu
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#33251D] mb-1">
                  Customer Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#33251D] mb-1">
                  Mobile Number (India) *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile e.g. 9848978656"
                  className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                />
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#33251D] mb-1">
                  <Gift className="h-3.5 w-3.5 text-[#E87524]" />
                  Birthday (Optional — for Birthday Discount!)
                </label>
                <input
                  type="date"
                  value={birthday}
                  onChange={(e) => setBirthday(e.target.value)}
                  className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2 text-sm focus:border-[#E87524] focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 rounded-xl bg-[#FFF8ED] p-3 text-xs text-[#33251D] cursor-pointer border border-[#E87524]/20">
                <input
                  type="checkbox"
                  checked={whatsappConsent}
                  onChange={(e) => setWhatsappConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-[#E87524]"
                />
                <span>
                  I agree to receive exclusive restaurant offers, festival wishes, and birthday discounts from Naidu Gari Family Restaurant on WhatsApp.
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] py-3 text-sm font-bold text-white shadow-md hover:brightness-105 disabled:opacity-60 transition"
              >
                {submitting ? 'Registering...' : 'Join Foodie Family'}
              </button>

              <button
                type="button"
                onClick={handleRegisterLater}
                className="w-full py-1.5 text-center text-xs font-medium text-[#6B5446] hover:text-[#33251D]"
              >
                Maybe later — remind me on my next visit
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
