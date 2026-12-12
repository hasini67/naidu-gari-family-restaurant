import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  MessageCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import { apiRequest } from '../lib/api';

const PICKUP_SLOTS = [
  '12:00 PM',
  '12:30 PM',
  '1:00 PM',
  '1:30 PM',
  '2:00 PM',
  '2:30 PM',
  '3:00 PM',
  '6:45 PM',
  '7:15 PM',
  '7:45 PM',
  '8:15 PM',
  '8:45 PM',
  '9:15 PM',
  '9:45 PM',
  '10:15 PM',
];

interface SubmittedOrder {
  orderCode: string;
  customerName: string;
  phone: string;
  pickupDate: string;
  pickupTime: string;
  subtotal: number;
  status: string;
  paymentMethod: string;
  items: Array<{ itemName: string; quantity: number; lineTotal: number; unitPrice: number }>;
}

export default function OrderPage() {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { settings } = useRestaurant();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupDate, setPickupDate] = useState(todayStr);
  const [pickupTime, setPickupTime] = useState('7:15 PM');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(null);
  const [whatsappUrl, setWhatsappUrl] = useState('');

  // Order Tracker
  const [trackCode, setTrackCode] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<SubmittedOrder | null>(null);
  const [trackError, setTrackError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        order: SubmittedOrder;
        whatsappUrl: string;
      }>('/api/public/orders', {
        method: 'POST',
        body: JSON.stringify({
          customerName,
          phone,
          pickupDate,
          pickupTime,
          specialInstructions,
          items: items.map((i) => ({
            menuItemId: i.menuItem.id,
            quantity: i.quantity,
          })),
        }),
      });
      setSubmittedOrder(res.order);
      setWhatsappUrl(res.whatsappUrl);
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit pickup order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError('');
    setTrackedOrder(null);
    if (!trackCode.trim()) return;
    try {
      const res = await apiRequest<{ order: SubmittedOrder }>(
        `/api/public/orders/${encodeURIComponent(trackCode.trim())}`,
      );
      setTrackedOrder(res.order);
    } catch (err) {
      setTrackError(err instanceof Error ? err.message : 'Order not found.');
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED] pb-20">
      <div className="bg-gradient-to-r from-[#33251D] to-[#4A2512] py-12 text-[#FFF8ED]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC857]/20 px-3 py-1 text-xs font-bold text-[#FFC857]">
            <ShoppingBag className="h-3.5 w-3.5" />
            Online Pickup Pre-Order
          </span>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white">
            Pre-Order for Pickup
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#FFF8ED]/80">
            Schedule your takeaway pickup at {settings.name}, Prakasam Nagar, Rajahmundry. Payment mode: Cash on Pickup.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8 space-y-10">
        {submittedOrder ? (
          <div className="mx-auto max-w-2xl rounded-3xl border border-[#E87524]/25 bg-[#FFFDF8] p-8 shadow-warm space-y-6">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-10 w-10 text-[#1F7A44] shrink-0" />
              <div>
                <span className="inline-block rounded-full bg-amber-100 border border-amber-300 px-3 py-0.5 text-xs font-bold text-amber-900">
                  Status: {submittedOrder.status} Confirmation
                </span>
                <h2 className="font-display text-3xl font-bold text-[#33251D] mt-1">
                  Order Received — {submittedOrder.orderCode}
                </h2>
              </div>
            </div>

            <p className="text-sm text-[#6B5446]">
              Your pre-order has been sent to our kitchen dashboard and is currently{' '}
              <strong>Pending Confirmation</strong> by the restaurant. Loyalty credits are awarded once your pickup is marked Completed.
            </p>

            <div className="rounded-2xl bg-[#FFF8ED] border border-[#E87524]/20 p-5 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-[#6B5446]">Customer:</span>
                  <p className="font-bold text-[#33251D]">{submittedOrder.customerName}</p>
                </div>
                <div>
                  <span className="text-[#6B5446]">Pickup Slot:</span>
                  <p className="font-bold text-[#33251D]">
                    {submittedOrder.pickupDate} at {submittedOrder.pickupTime}
                  </p>
                </div>
                <div>
                  <span className="text-[#6B5446]">Payment:</span>
                  <p className="font-bold text-[#33251D]">{submittedOrder.paymentMethod}</p>
                </div>
                <div>
                  <span className="text-[#6B5446]">Total Payable:</span>
                  <p className="font-bold text-[#C95719] text-base">₹{submittedOrder.subtotal}</p>
                </div>
              </div>

              <div className="border-t border-[#E87524]/15 pt-3 space-y-1.5">
                {submittedOrder.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-xs">
                    <span>
                      {it.itemName} × {it.quantity}
                    </span>
                    <span className="font-semibold">₹{it.lineTotal}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-bold text-[#0E2918] shadow"
                >
                  <MessageCircle className="h-4 w-4" />
                  Enquire About Order on WhatsApp
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setTrackCode(submittedOrder.orderCode);
                  setSubmittedOrder(null);
                }}
                className="rounded-full border border-[#33251D]/20 px-5 py-3 text-sm font-bold text-[#33251D]"
              >
                Place Another Order
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Cart Review */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-3xl border border-[#E87524]/20 bg-[#FFFDF8] p-6 shadow-card">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-2xl font-bold text-[#33251D]">
                    Selected Dishes ({items.length})
                  </h2>
                  <Link to="/menu" className="text-xs font-bold text-[#C95719] hover:underline">
                    + Add more dishes
                  </Link>
                </div>

                {items.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <ShoppingBag className="mx-auto h-10 w-10 text-[#E87524]/40" />
                    <p className="text-sm text-[#6B5446]">Your pickup cart is currently empty.</p>
                    <Link
                      to="/menu"
                      className="inline-block rounded-full bg-[#E87524] px-5 py-2.5 text-xs font-bold text-white"
                    >
                      Browse Menu
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {items.map(({ menuItem, quantity }) => (
                      <div
                        key={menuItem.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#E87524]/15 bg-white p-4"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-bold text-sm text-[#33251D]">{menuItem.name}</p>
                          <p className="text-xs text-[#6B5446]">₹{menuItem.price} per portion</p>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="flex items-center rounded-full border border-[#E87524]/30 bg-[#FFF8ED]">
                            <button
                              type="button"
                              onClick={() => updateQuantity(menuItem.id, quantity - 1)}
                              className="p-1.5 hover:text-[#E87524]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="px-2.5 text-xs font-bold">{quantity}</span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(menuItem.id, quantity + 1)}
                              className="p-1.5 hover:text-[#E87524]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="w-16 text-right font-bold text-sm text-[#33251D]">
                            ₹{menuItem.price * quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeItem(menuItem.id)}
                            className="p-1 text-[#6B5446] hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    ))}

                    <div className="flex items-center justify-between border-t border-[#E87524]/15 pt-4 text-lg font-extrabold text-[#33251D]">
                      <span>Order Subtotal</span>
                      <span className="text-[#C95719]">₹{subtotal}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Checkout Form */}
            <div className="lg:col-span-5">
              <form
                onSubmit={handleSubmit}
                className="rounded-3xl border border-[#E87524]/20 bg-[#FFFDF8] p-6 shadow-card space-y-4"
              >
                <h2 className="font-display text-2xl font-bold text-[#33251D]">Pickup Details</h2>

                {error && (
                  <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#33251D] mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter full name"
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
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#33251D] mb-1">
                      Pickup Date *
                    </label>
                    <input
                      type="date"
                      required
                      min={todayStr}
                      value={pickupDate}
                      onChange={(e) => setPickupDate(e.target.value)}
                      className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#33251D] mb-1">
                      Pickup Time *
                    </label>
                    <select
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
                    >
                      {PICKUP_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="rounded-xl bg-[#FFF8ED] border border-[#E87524]/20 p-3 text-xs text-[#6B5446] flex items-start gap-2">
                  <Clock className="h-4 w-4 text-[#E87524] shrink-0 mt-0.5" />
                  <span>
                    Service Hours: Lunch {settings.lunchHours} • Dinner {settings.dinnerHours}. Payment: <strong>Cash on Pickup</strong>.
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#33251D] mb-1">
                    Special Instructions (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={specialInstructions}
                    onChange={(e) => setSpecialInstructions(e.target.value)}
                    placeholder="Spice level, extra raita, packaging notes..."
                    className="w-full rounded-xl border border-[#33251D]/15 bg-white px-3.5 py-2 text-sm focus:border-[#E87524] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={items.length === 0 || submitting}
                  className="w-full rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] py-3.5 text-sm font-bold text-white shadow-md hover:brightness-105 disabled:opacity-50 transition"
                >
                  {submitting ? 'Submitting Order...' : `Submit Pickup Order (₹${subtotal})`}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* Order Status Tracker */}
        <div className="rounded-3xl border border-[#E87524]/20 bg-[#FFFDF8] p-6 shadow-card">
          <h3 className="font-display text-2xl font-bold text-[#33251D]">
            Check Pickup Order Status
          </h3>
          <form onSubmit={handleTrackOrder} className="mt-3 flex flex-col sm:flex-row gap-3 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5446]" />
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="Enter Order ID (e.g. NG-20261212-1234)"
                className="w-full rounded-xl border border-[#33251D]/15 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-[#E87524] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[#33251D] px-5 py-2.5 text-sm font-bold text-[#FFC857] hover:bg-[#C95719] hover:text-white transition"
            >
              Track Order
            </button>
          </form>

          {trackError && <p className="mt-3 text-xs font-medium text-red-600">{trackError}</p>}

          {trackedOrder && (
            <div className="mt-4 rounded-2xl border border-[#E87524]/25 bg-[#FFF8ED] p-4 flex flex-wrap items-center justify-between gap-4 text-sm">
              <div>
                <p className="font-bold text-[#33251D]">
                  {trackedOrder.orderCode} — {trackedOrder.customerName}
                </p>
                <p className="text-xs text-[#6B5446]">
                  Pickup: {trackedOrder.pickupDate} at {trackedOrder.pickupTime} • ₹{trackedOrder.subtotal} ({trackedOrder.paymentMethod})
                </p>
              </div>
              <span className="rounded-full bg-[#E87524] px-4 py-1 text-xs font-bold text-white">
                {trackedOrder.status}
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
