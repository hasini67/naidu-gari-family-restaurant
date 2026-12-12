import React, { useState } from 'react';
import { Award, CheckCircle2, Gift, History, Search, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatIndianPhoneDisplay } from '../../shared/validation';

interface LoyaltyLookupResponse {
  customer: {
    id: number;
    name: string;
    phone: string;
    birthday: string | null;
    loyaltyCredits: number;
    totalMealsCompleted: number;
    mealsTarget: number;
    mealsRemainingForFree: number;
  };
  rewards: Array<{
    id: number;
    rewardType: string;
    title: string;
    couponCode: string;
    discountPercent: number | null;
    status: string;
    validFrom: string;
    validUntil: string;
    redeemedAt: string | null;
  }>;
  transactions: Array<{
    id: number;
    type: string;
    creditsDelta: number;
    note: string;
    createdAt: string;
  }>;
}

export default function LoyaltyPage() {
  const [phoneInput, setPhoneInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notFound, setNotFound] = useState(false);
  const [profile, setProfile] = useState<LoyaltyLookupResponse | null>(null);

  // Registration form when new
  const [regName, setRegName] = useState('');
  const [regBirthday, setRegBirthday] = useState('');
  const [regConsent, setRegConsent] = useState(false);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotFound(false);
    setLoading(true);
    try {
      const res = await apiRequest<LoyaltyLookupResponse>(
        `/api/public/loyalty/lookup?phone=${encodeURIComponent(phoneInput)}`,
      );
      setProfile(res);
    } catch (err) {
      const eObj = err as Error & { status?: number };
      if (eObj.status === 404) {
        setNotFound(true);
      }
      setError(eObj.message || 'Lookup failed.');
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest<LoyaltyLookupResponse>('/api/public/loyalty/register', {
        method: 'POST',
        body: JSON.stringify({
          name: regName,
          phone: phoneInput,
          birthday: regBirthday || null,
          whatsappConsent: regConsent,
        }),
      });
      setProfile(res);
      setNotFound(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const progressPct = profile
    ? Math.min(
        100,
        Math.round((profile.customer.loyaltyCredits / profile.customer.mealsTarget) * 100),
      )
    : 0;

  return (
    <div className="min-h-screen bg-[#FFF8ED] pb-20">
      <div className="bg-gradient-to-r from-[#33251D] to-[#4A2512] py-12 text-[#FFF8ED]">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC857]/20 px-3 py-1 text-xs font-bold text-[#FFC857]">
            <Award className="h-3.5 w-3.5" />
            Naidu Gari Rewards Club
          </span>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white">
            Loyalty & Birthday Rewards
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#FFF8ED]/80">
            Every 10th verified completed meal unlocks a free meal reward, plus automatic Birthday Discount coupons for registered members.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8 space-y-8">
        {/* Lookup Box */}
        <div className="rounded-3xl border border-[#E87524]/20 bg-[#FFFDF8] p-6 sm:p-8 shadow-card">
          <h2 className="font-display text-2xl font-bold text-[#33251D]">
            Check Your Loyalty Dashboard
          </h2>
          <p className="text-xs text-[#6B5446] mt-1">
            Enter your 10-digit Indian mobile number to view loyalty credits, free meal progress, and birthday coupons.
          </p>

          <form onSubmit={handleLookup} className="mt-4 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5446]" />
              <input
                type="tel"
                required
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                placeholder="Enter 10-digit mobile e.g. 9848978656"
                className="w-full rounded-xl border border-[#33251D]/15 bg-white pl-10 pr-4 py-3 text-sm focus:border-[#E87524] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] px-6 py-3 text-sm font-bold text-white shadow hover:brightness-105 disabled:opacity-50"
            >
              {loading ? 'Checking...' : 'Check Rewards'}
            </button>
          </form>

          {error && (
            <p className="mt-3 text-xs font-medium text-red-600">{error}</p>
          )}

          {/* Registration form if phone not yet in system */}
          {notFound && (
            <form
              onSubmit={handleRegister}
              className="mt-6 rounded-2xl border border-[#FFC857]/60 bg-[#FFF8ED] p-5 space-y-4"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-[#33251D]">
                <Sparkles className="h-4 w-4 text-[#E87524]" />
                Register {formatIndianPhoneDisplay(phoneInput)} in Loyalty Club
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Your Full Name *"
                  className="rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                />
                <input
                  type="date"
                  value={regBirthday}
                  onChange={(e) => setRegBirthday(e.target.value)}
                  aria-label="Birthday (optional)"
                  className="rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[#33251D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={regConsent}
                  onChange={(e) => setRegConsent(e.target.checked)}
                  className="h-4 w-4 accent-[#E87524]"
                />
                Send me festive offers and birthday wishes on WhatsApp
              </label>

              <button
                type="submit"
                disabled={loading}
                className="rounded-xl bg-[#33251D] px-5 py-2.5 text-sm font-bold text-[#FFC857] hover:bg-[#C95719] hover:text-white transition"
              >
                Create Loyalty Account
              </button>
            </form>
          )}
        </div>

        {/* Customer Loyalty Dashboard */}
        {profile && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="md:col-span-2 rounded-3xl border border-[#E87524]/25 bg-white p-6 shadow-card space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#C95719]">
                      Loyalty Member
                    </p>
                    <h3 className="font-display text-3xl font-bold text-[#33251D]">
                      {profile.customer.name}
                    </h3>
                    <p className="text-xs text-[#6B5446]">
                      {formatIndianPhoneDisplay(profile.customer.phone)}
                      {profile.customer.birthday ? ` • Birthday: ${profile.customer.birthday}` : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-3xl font-extrabold text-[#E87524]">
                      {profile.customer.loyaltyCredits}/{profile.customer.mealsTarget}
                    </span>
                    <p className="text-[11px] text-[#6B5446]">Credits toward Free Meal</p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="h-4 w-full overflow-hidden rounded-full bg-[#FFF8ED] border border-[#E87524]/20">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#E87524] to-[#FFC857] transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-xs font-semibold text-[#6B5446]">
                    <span>
                      {profile.customer.mealsRemainingForFree} more verified meal(s) until your next FREE meal!
                    </span>
                    <span>Total Completed Meals: {profile.customer.totalMealsCompleted}</span>
                  </div>
                </div>

                {/* Stamp Grid */}
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 pt-2">
                  {Array.from({ length: profile.customer.mealsTarget }).map((_, idx) => {
                    const filled = idx < profile.customer.loyaltyCredits;
                    return (
                      <div
                        key={idx}
                        className={`flex h-10 items-center justify-center rounded-xl border text-xs font-bold ${
                          filled
                            ? 'border-[#E87524] bg-[#E87524] text-white shadow-xs'
                            : 'border-[#E87524]/20 bg-[#FFF8ED] text-[#6B5446]'
                        }`}
                      >
                        {idx === profile.customer.mealsTarget - 1 ? 'FREE' : idx + 1}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Birthday & Available Rewards Summary */}
              <div className="rounded-3xl border border-[#FFC857]/50 bg-[#33251D] p-6 text-[#FFF8ED] shadow-card space-y-4">
                <div className="flex items-center gap-2 text-[#FFC857]">
                  <Gift className="h-5 w-5" />
                  <h4 className="font-display text-2xl font-bold">Your Rewards</h4>
                </div>
                {profile.rewards.length === 0 ? (
                  <p className="text-xs text-[#FFF8ED]/75">
                    No rewards unlocked yet. Complete 10 verified meals or add your birthday to unlock coupons!
                  </p>
                ) : (
                  <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                    {profile.rewards.map((rw) => (
                      <div
                        key={rw.id}
                        className="rounded-2xl border border-[#FFC857]/30 bg-white/10 p-3 text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#FFC857]">{rw.title}</span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              rw.status === 'available'
                                ? 'bg-emerald-500 text-white'
                                : 'bg-stone-500 text-white'
                            }`}
                          >
                            {rw.status}
                          </span>
                        </div>
                        <p className="font-mono text-sm font-bold tracking-wider text-white">
                          {rw.couponCode}
                        </p>
                        <p className="text-[11px] text-[#FFF8ED]/70">
                          Valid: {rw.validFrom} to {rw.validUntil}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Transaction History */}
            <div className="rounded-3xl border border-[#E87524]/20 bg-white p-6 shadow-card">
              <div className="flex items-center gap-2 mb-4">
                <History className="h-5 w-5 text-[#E87524]" />
                <h4 className="font-display text-2xl font-bold text-[#33251D]">
                  Recent Loyalty Activity
                </h4>
              </div>
              {profile.transactions.length === 0 ? (
                <p className="text-xs text-[#6B5446]">No loyalty transactions recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#E87524]/10 text-sm">
                  {profile.transactions.map((tx) => (
                    <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-4 w-4 text-[#E87524] shrink-0" />
                        <div>
                          <p className="font-medium text-[#33251D]">{tx.note}</p>
                          <p className="text-[11px] text-[#6B5446]">
                            {new Date(tx.createdAt).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`font-bold ${
                          tx.creditsDelta > 0
                            ? 'text-emerald-700'
                            : tx.creditsDelta < 0
                              ? 'text-[#C95719]'
                              : 'text-[#6B5446]'
                        }`}
                      >
                        {tx.creditsDelta > 0 ? `+${tx.creditsDelta}` : tx.creditsDelta}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
