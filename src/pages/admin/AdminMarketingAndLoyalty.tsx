import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Download,
  Gift,
  MessageCircle,
  Plus,
  Search,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { FESTIVALS } from '../../../shared/constants';
import { apiRequest, getAdminToken } from '../../lib/api';

interface Lead {
  id: number;
  name: string;
  phone: string;
  birthday: string | null;
  whatsappConsent: boolean;
  consentTimestamp: string;
  source: string;
  createdAt: string;
}

interface Campaign {
  id: number;
  festivalName: string;
  title: string;
  greetingMessage: string;
  promoOffer: string;
  scheduledDate: string;
  status: string;
  targetAudienceCount: number;
  deliveredCount: number;
  deliveryMethod: string;
  lastAttemptNote: string;
}

interface AdminCustomer {
  id: number;
  name: string;
  phone: string;
  birthday: string | null;
  loyaltyCredits: number;
  totalMealsCompleted: number;
  totalOrders: number;
  rewards: Array<{
    id: number;
    title: string;
    couponCode: string;
    status: string;
    validUntil: string;
  }>;
  orders: Array<{
    id: number;
    orderCode: string;
    subtotal: number;
    status: string;
    createdAt: string;
  }>;
}

export function AdminLeadsManager() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState('');
  const [consentOnly, setConsentOnly] = useState(false);

  const loadLeads = async () => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (consentOnly) params.set('consentOnly', 'true');
    const res = await apiRequest<{ leads: Lead[] }>(
      `/api/admin/leads?${params.toString()}`,
      {},
      true,
    );
    setLeads(res.leads);
  };

  useEffect(() => {
    void loadLeads();
  }, [consentOnly]);

  const handleExport = async () => {
    const token = getAdminToken();
    const res = await fetch('/api/admin/leads/export', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    const csv = await res.text();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'naidu-gari-customer-leads.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteLead = async (id: number) => {
    await apiRequest(`/api/admin/leads/${id}`, { method: 'DELETE' }, true);
    await loadLeads();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#33251D]">Customer Leads</h2>
          <p className="text-xs text-[#6B5446]">
            Leads collected via the Foodie Family popup with verified Indian mobile numbers and WhatsApp consent timestamps.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleExport()}
          className="inline-flex items-center gap-2 rounded-xl bg-[#33251D] px-4 py-2 text-xs font-bold text-[#FFC857]"
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5446]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void loadLeads();
            }}
            placeholder="Search name or mobile..."
            className="w-full rounded-xl border border-[#33251D]/15 bg-white pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadLeads()}
          className="rounded-xl bg-[#E87524] px-4 py-2 text-xs font-bold text-white"
        >
          Search
        </button>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#33251D]">
          <input
            type="checkbox"
            checked={consentOnly}
            onChange={(e) => setConsentOnly(e.target.checked)}
            className="accent-[#E87524]"
          />
          WhatsApp Opt-in Only
        </label>
      </div>

      <div className="rounded-2xl border border-[#E87524]/20 bg-white p-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E87524]/15 text-[#6B5446]">
            <tr>
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Mobile</th>
              <th className="py-2 pr-3">Birthday</th>
              <th className="py-2 pr-3">WhatsApp Consent</th>
              <th className="py-2 pr-3">Consent Time</th>
              <th className="py-2 text-right">Delete</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E87524]/10">
            {leads.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 pr-3 font-bold text-[#33251D]">{l.name}</td>
                <td className="py-2.5 pr-3 font-mono">+91 {l.phone}</td>
                <td className="py-2.5 pr-3">{l.birthday || '—'}</td>
                <td className="py-2.5 pr-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      l.whatsappConsent
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {l.whatsappConsent ? 'Opted In' : 'No Consent'}
                  </span>
                </td>
                <td className="py-2.5 pr-3 text-[#6B5446]">
                  {new Date(l.consentTimestamp).toLocaleString('en-IN')}
                </td>
                <td className="py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => void deleteLead(l.id)}
                    className="text-red-600 hover:text-red-800"
                  >
                    <Trash2 className="h-4 w-4 inline" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {leads.length === 0 && (
          <p className="py-6 text-center text-xs text-[#6B5446]">No customer leads yet.</p>
        )}
      </div>
    </div>
  );
}

export function AdminFestivalCampaigns() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [optedIn, setOptedIn] = useState<Array<{ id: number; name: string; phone: string }>>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [cloudConfigured, setCloudConfigured] = useState(false);

  const [festivalName, setFestivalName] = useState<string>(FESTIVALS[0].key);
  const [title, setTitle] = useState(`${FESTIVALS[0].label} Family Celebration Offer`);
  const [greetingMessage, setGreetingMessage] = useState<string>(FESTIVALS[0].defaultGreeting);
  const [promoOffer, setPromoOffer] = useState('Celebrate with 10% off family biryani combos!');
  const [scheduledDate, setScheduledDate] = useState(new Date().toISOString().slice(0, 10));

  const [dispatchLinks, setDispatchLinks] = useState<
    Array<{ id: number; name: string; phone: string; whatsappUrl: string }>
  >([]);
  const [statusMsg, setStatusMsg] = useState('');

  const loadData = async () => {
    const res = await apiRequest<{
      campaigns: Campaign[];
      optedInRecipients: Array<{ id: number; name: string; phone: string }>;
      cloudApiConfigured: boolean;
    }>('/api/admin/campaigns', {}, true);
    setCampaigns(res.campaigns);
    setOptedIn(res.optedInRecipients);
    setSelectedIds(res.optedInRecipients.map((r) => r.id));
    setCloudConfigured(res.cloudApiConfigured);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleFestivalChange = (key: string) => {
    setFestivalName(key);
    const f = FESTIVALS.find((x) => x.key === key);
    if (f) {
      setTitle(`${f.label} Family Celebration Offer`);
      setGreetingMessage(f.defaultGreeting);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    await apiRequest(
      '/api/admin/campaigns',
      {
        method: 'POST',
        body: JSON.stringify({
          festivalName,
          title,
          greetingMessage,
          promoOffer,
          scheduledDate,
          status: 'Scheduled',
        }),
      },
      true,
    );
    setStatusMsg('Festival campaign saved.');
    await loadData();
  };

  const handleDispatch = async (campaignId: number) => {
    setStatusMsg('');
    setDispatchLinks([]);
    try {
      const res = await apiRequest<{
        mode: string;
        note?: string;
        links?: Array<{ id: number; name: string; phone: string; whatsappUrl: string }>;
        delivered?: number;
        total?: number;
      }>(
        `/api/admin/campaigns/${campaignId}/dispatch`,
        {
          method: 'POST',
          body: JSON.stringify({ recipientLeadIds: selectedIds }),
        },
        true,
      );

      if (res.mode === 'click_to_whatsapp' && res.links) {
        setDispatchLinks(res.links);
        setStatusMsg(res.note || 'Generated Click-to-WhatsApp links.');
      } else {
        setStatusMsg(
          `WhatsApp Cloud API confirmed delivery to ${res.delivered ?? 0} of ${res.total ?? 0} opted-in customer(s).`,
        );
      }
      await loadData();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to run campaign.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#33251D]">
            Festival WhatsApp Campaigns
          </h2>
          <p className="text-xs text-[#6B5446]">
            Only customers with explicit WhatsApp marketing consent ({optedIn.length} opted-in) can be messaged.
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-bold ${
            cloudConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-900'
          }`}
        >
          {cloudConfigured
            ? 'WhatsApp Business Cloud API Active'
            : 'Cloud API Not Configured — Using Click-to-WhatsApp Links'}
        </span>
      </div>

      {statusMsg && (
        <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 text-xs font-medium text-amber-950">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleCreate}
          className="lg:col-span-7 rounded-2xl border border-[#E87524]/20 bg-white p-5 space-y-3"
        >
          <h3 className="font-display text-xl font-bold text-[#33251D]">
            Create Festival Greeting Campaign
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Festival</label>
              <select
                value={festivalName}
                onChange={(e) => handleFestivalChange(e.target.value)}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
              >
                {FESTIVALS.map((f) => (
                  <option key={f.key} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#6B5446] mb-1">
                Scheduled Date
              </label>
              <input
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Campaign Title"
            className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />

          <textarea
            rows={3}
            required
            value={greetingMessage}
            onChange={(e) => setGreetingMessage(e.target.value)}
            className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />

          <input
            type="text"
            value={promoOffer}
            onChange={(e) => setPromoOffer(e.target.value)}
            placeholder="Promotional Offer (optional)"
            className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />

          <div className="rounded-xl bg-[#FFF8ED] border border-[#E87524]/20 p-3 text-xs">
            <p className="font-bold text-[#C95719] mb-1">Live WhatsApp Message Preview:</p>
            <p className="whitespace-pre-line text-[#33251D]">
              Namaste [Customer Name]! {greetingMessage}
              {promoOffer ? `\n\nOffer: ${promoOffer}` : ''}
            </p>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] px-5 py-2.5 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Save Festival Campaign
          </button>
        </form>

        {/* Opted-in Audience Selector */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E87524]/20 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl font-bold text-[#33251D]">
              Opted-In Recipients ({selectedIds.length}/{optedIn.length})
            </h3>
            <button
              type="button"
              onClick={() =>
                setSelectedIds(
                  selectedIds.length === optedIn.length ? [] : optedIn.map((r) => r.id),
                )
              }
              className="text-xs font-bold text-[#C95719] hover:underline"
            >
              {selectedIds.length === optedIn.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>

          <div className="max-h-64 overflow-y-auto divide-y divide-[#E87524]/10 text-xs">
            {optedIn.map((r) => (
              <label key={r.id} className="flex items-center justify-between py-2 cursor-pointer">
                <span>
                  <strong>{r.name}</strong> (+91 {r.phone})
                </span>
                <input
                  type="checkbox"
                  checked={selectedIds.includes(r.id)}
                  onChange={(e) =>
                    setSelectedIds((prev) =>
                      e.target.checked ? [...prev, r.id] : prev.filter((x) => x !== r.id),
                    )
                  }
                  className="accent-[#E87524]"
                />
              </label>
            ))}
            {optedIn.length === 0 && (
              <p className="py-6 text-center text-[#6B5446]">
                No opted-in leads yet. Customers who check WhatsApp consent in the popup appear here.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Click-to-WhatsApp Fallback Links */}
      {dispatchLinks.length > 0 && (
        <div className="rounded-2xl border border-[#25D366]/40 bg-[#F2FFF6] p-5 space-y-3">
          <h4 className="font-bold text-sm text-[#0E2918]">
            Click-to-WhatsApp Ready Links ({dispatchLinks.length} opted-in customer(s))
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {dispatchLinks.map((lnk) => (
              <a
                key={lnk.id}
                href={lnk.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-[#25D366] bg-white px-3 py-2 text-xs font-bold text-[#0E2918] hover:bg-[#25D366]/15"
              >
                <span>
                  {lnk.name} (+91 {lnk.phone})
                </span>
                <MessageCircle className="h-4 w-4 text-[#1F7A44]" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Existing Campaigns */}
      <div className="space-y-3">
        {campaigns.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-[#E87524]/20 bg-white p-4 flex flex-wrap items-center justify-between gap-4"
          >
            <div className="space-y-1 max-w-2xl">
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#FFF8ED] border border-[#E87524]/30 px-2.5 py-0.5 text-[10px] font-bold text-[#C95719]">
                  {c.festivalName}
                </span>
                <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-bold text-[#33251D]">
                  {c.status}
                </span>
                <span className="text-[11px] text-[#6B5446]">Scheduled: {c.scheduledDate}</span>
              </div>
              <p className="font-bold text-sm text-[#33251D]">{c.title}</p>
              <p className="text-xs text-[#6B5446]">{c.greetingMessage}</p>
              {c.lastAttemptNote && (
                <p className="text-[11px] text-amber-800">{c.lastAttemptNote}</p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleDispatch(c.id)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-bold text-[#0E2918]"
              >
                <Send className="h-3.5 w-3.5" />
                {cloudConfigured ? 'Send via Cloud API' : 'Prepare WhatsApp Links'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  await apiRequest(`/api/admin/campaigns/${c.id}`, { method: 'DELETE' }, true);
                  await loadData();
                }}
                className="rounded-xl border border-red-200 p-2 text-red-600 hover:bg-red-50"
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

export function AdminLoyaltyAndCustomers({ mode }: { mode: 'loyalty' | 'customers' }) {
  const [customers, setCustomers] = useState<AdminCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [msg, setMsg] = useState('');

  // Add customer form
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newBirthday, setNewBirthday] = useState('');

  const loadCustomers = async () => {
    const params = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
    const res = await apiRequest<{ customers: AdminCustomer[] }>(
      `/api/admin/customers${params}`,
      {},
      true,
    );
    setCustomers(res.customers);
  };

  useEffect(() => {
    void loadCustomers();
  }, []);

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    await apiRequest(
      '/api/admin/customers',
      {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          phone: newPhone,
          birthday: newBirthday || null,
          whatsappConsent: true,
        }),
      },
      true,
    );
    setNewName('');
    setNewPhone('');
    setNewBirthday('');
    setMsg('Customer profile created.');
    await loadCustomers();
  };

  const awardMeal = async (customerId: number) => {
    setMsg('');
    const res = await apiRequest<{ unlockedReward?: { couponCode: string } | null }>(
      '/api/admin/loyalty/award',
      {
        method: 'POST',
        body: JSON.stringify({ customerId, note: 'Verified Dine-In / Counter Meal (+1)' }),
      },
      true,
    );
    setMsg(
      res.unlockedReward
        ? `Credited +1 meal! Customer unlocked FREE MEAL coupon: ${res.unlockedReward.couponCode}`
        : 'Credited +1 verified meal to customer.',
    );
    await loadCustomers();
  };

  const issueBirthdayCoupon = async (customerId: number) => {
    setMsg('');
    try {
      const res = await apiRequest<{ coupon: { couponCode: string } }>(
        `/api/admin/loyalty/birthday-coupon/${customerId}`,
        { method: 'POST' },
        true,
      );
      setMsg(`Issued birthday coupon: ${res.coupon.couponCode}`);
      await loadCustomers();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not issue birthday coupon.');
    }
  };

  const redeemReward = async (rewardId: number) => {
    setMsg('');
    try {
      const res = await apiRequest<{ reward: { couponCode: string } }>(
        `/api/admin/loyalty/rewards/${rewardId}/redeem`,
        { method: 'POST' },
        true,
      );
      setMsg(`Redeemed reward ${res.reward.couponCode} successfully.`);
      await loadCustomers();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Unable to redeem reward.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#33251D]">
          {mode === 'loyalty' ? 'Loyalty & Reward Management' : 'Customer Management'}
        </h2>
        <p className="text-xs text-[#6B5446]">
          Search customers, track verified meal credits (Every 10th Meal Free), issue birthday coupons, and redeem rewards without duplicates.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {msg}
        </div>
      )}

      {/* Quick Add Customer */}
      <form
        onSubmit={handleAddCustomer}
        className="rounded-2xl border border-[#E87524]/20 bg-white p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Customer Name</label>
          <input
            type="text"
            required
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Full name"
            className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Mobile Number</label>
          <input
            type="tel"
            required
            value={newPhone}
            onChange={(e) => setNewPhone(e.target.value)}
            placeholder="10-digit Indian mobile"
            className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="block text-[11px] font-bold text-[#6B5446] mb-1">Birthday (Optional)</label>
          <input
            type="date"
            value={newBirthday}
            onChange={(e) => setNewBirthday(e.target.value)}
            className="w-full rounded-xl border border-[#33251D]/15 px-3 py-2 text-xs"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#33251D] px-4 py-2.5 text-xs font-bold text-[#FFC857]"
        >
          <UserPlus className="h-3.5 w-3.5" /> Add Customer
        </button>
      </form>

      {/* Search */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5446]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void loadCustomers();
            }}
            placeholder="Search customer by name or mobile..."
            className="w-full rounded-xl border border-[#33251D]/15 bg-white pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadCustomers()}
          className="rounded-xl bg-[#E87524] px-4 py-2 text-xs font-bold text-white"
        >
          Search
        </button>
      </div>

      {/* Customer Cards */}
      <div className="space-y-4">
        {customers.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border border-[#E87524]/20 bg-white p-5 shadow-xs space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-bold text-base text-[#33251D]">{c.name}</h3>
                <p className="text-xs text-[#6B5446]">
                  +91 {c.phone} {c.birthday ? `• Birthday: ${c.birthday}` : ''} • Completed Meals:{' '}
                  <strong>{c.totalMealsCompleted}</strong> • Credits:{' '}
                  <strong className="text-[#C95719]">{c.loyaltyCredits}/10</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void awardMeal(c.id)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#E87524] px-3 py-1.5 text-xs font-bold text-white"
                >
                  <Award className="h-3.5 w-3.5" /> +1 Verified Meal
                </button>
                {c.birthday && (
                  <button
                    type="button"
                    onClick={() => void issueBirthdayCoupon(c.id)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#FFC857] px-3 py-1.5 text-xs font-bold text-[#33251D]"
                  >
                    <Gift className="h-3.5 w-3.5" /> Issue Birthday Coupon
                  </button>
                )}
              </div>
            </div>

            {c.rewards.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {c.rewards.map((rw) => (
                  <div
                    key={rw.id}
                    className="flex items-center gap-2 rounded-xl border border-[#E87524]/25 bg-[#FFF8ED] px-3 py-1.5 text-xs"
                  >
                    <span className="font-bold text-[#33251D]">{rw.title}</span>
                    <span className="font-mono text-[#C95719]">{rw.couponCode}</span>
                    {rw.status === 'available' ? (
                      <button
                        type="button"
                        onClick={() => void redeemReward(rw.id)}
                        className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white"
                      >
                        Redeem
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#6B5446] uppercase">
                        <CheckCircle2 className="h-3 w-3" /> {rw.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {c.orders.length > 0 && (
              <div className="text-[11px] text-[#6B5446] pt-1">
                Recent Orders:{' '}
                {c.orders
                  .slice(0, 4)
                  .map((o) => `${o.orderCode} (₹${o.subtotal} - ${o.status})`)
                  .join(' • ')}
              </div>
            )}
          </div>
        ))}
        {customers.length === 0 && (
          <p className="py-8 text-center text-xs text-[#6B5446]">No customers registered yet.</p>
        )}
      </div>
    </div>
  );
}
