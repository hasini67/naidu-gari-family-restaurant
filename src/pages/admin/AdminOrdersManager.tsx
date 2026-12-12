import { useEffect, useState } from 'react';
import { CheckCircle2, Search, XCircle } from 'lucide-react';
import { ORDER_STATUSES } from '../../../shared/constants';
import { apiRequest } from '../../lib/api';

interface AdminOrder {
  id: number;
  orderCode: string;
  customerName: string;
  phone: string;
  pickupDate: string;
  pickupTime: string;
  specialInstructions: string;
  subtotal: number;
  paymentMethod: string;
  status: string;
  loyaltyAwarded: boolean;
  createdAt: string;
  items: Array<{ id: number; itemName: string; quantity: number; lineTotal: number }>;
}

export default function AdminOrdersManager() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState('');

  const loadOrders = async () => {
    const params = new URLSearchParams();
    if (statusFilter !== 'All') params.set('status', statusFilter);
    if (search.trim()) params.set('search', search.trim());
    const res = await apiRequest<{ orders: AdminOrder[] }>(
      `/api/admin/orders?${params.toString()}`,
      {},
      true,
    );
    setOrders(res.orders);
  };

  useEffect(() => {
    void loadOrders();
  }, [statusFilter]);

  const updateStatus = async (orderId: number, status: string) => {
    setNotice('');
    const res = await apiRequest<{
      order: AdminOrder;
      loyaltyResult?: { unlockedReward?: { couponCode: string } | null } | null;
    }>(
      `/api/admin/orders/${orderId}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      },
      true,
    );

    if (status === 'Completed' && res.loyaltyResult) {
      setNotice(
        res.loyaltyResult.unlockedReward
          ? `Order ${res.order.orderCode} completed! Customer earned +1 loyalty credit and unlocked FREE MEAL (${res.loyaltyResult.unlockedReward.couponCode})!`
          : `Order ${res.order.orderCode} completed! +1 loyalty credit awarded to customer.`,
      );
    } else {
      setNotice(`Order ${res.order.orderCode} updated to ${status}.`);
    }
    await loadOrders();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-3xl font-bold text-[#33251D]">Online Pickup Orders</h2>
        <p className="text-xs text-[#6B5446]">
          Manage pickup workflow: Pending → Accepted → Preparing → Ready for Pickup → Completed. Loyalty credits are awarded only upon Completed status.
        </p>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {notice}
        </div>
      )}

      <div className="flex flex-wrap gap-3 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B5446]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void loadOrders();
            }}
            placeholder="Search Order ID, customer name, or phone..."
            className="w-full rounded-xl border border-[#33251D]/15 bg-white pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => void loadOrders()}
          className="rounded-xl bg-[#33251D] px-4 py-2 text-xs font-bold text-[#FFC857]"
        >
          Search
        </button>
        <div className="flex flex-wrap gap-1.5">
          {['All', ...ORDER_STATUSES].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${
                statusFilter === st
                  ? 'bg-[#E87524] text-white'
                  : 'bg-white border border-[#E87524]/20 text-[#33251D]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-[#E87524]/20 bg-white p-10 text-center text-sm text-[#6B5446]">
          No pickup orders match the selected filter.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-[#E87524]/20 bg-white p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-[#33251D]">
                      {order.orderCode}
                    </span>
                    <span className="rounded-full bg-[#FFF8ED] border border-[#E87524]/30 px-2.5 py-0.5 text-[11px] font-bold text-[#C95719]">
                      {order.status}
                    </span>
                    {order.loyaltyAwarded && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                        Loyalty Credited
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6B5446] mt-1">
                    <strong>{order.customerName}</strong> (+91 {order.phone}) • Pickup:{' '}
                    {order.pickupDate} at {order.pickupTime} • {order.paymentMethod}
                  </p>
                  {order.specialInstructions && (
                    <p className="text-xs italic text-amber-800 mt-1">
                      Note: {order.specialInstructions}
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-[#C95719]">₹{order.subtotal}</p>
                  <p className="text-[11px] text-[#6B5446]">
                    {new Date(order.createdAt).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-[#FFF8ED] p-3 text-xs space-y-1">
                {order.items.map((it) => (
                  <div key={it.id} className="flex justify-between">
                    <span>
                      {it.itemName} × {it.quantity}
                    </span>
                    <span className="font-semibold">₹{it.lineTotal}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {order.status === 'Pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => void updateStatus(order.id, 'Accepted')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Accept Order
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateStatus(order.id, 'Rejected')}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </>
                )}
                {order.status === 'Accepted' && (
                  <button
                    type="button"
                    onClick={() => void updateStatus(order.id, 'Preparing')}
                    className="rounded-lg bg-[#E87524] px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Mark Preparing
                  </button>
                )}
                {order.status === 'Preparing' && (
                  <button
                    type="button"
                    onClick={() => void updateStatus(order.id, 'Ready for Pickup')}
                    className="rounded-lg bg-[#FFC857] px-3 py-1.5 text-xs font-bold text-[#33251D]"
                  >
                    Mark Ready for Pickup
                  </button>
                )}
                {order.status === 'Ready for Pickup' && (
                  <button
                    type="button"
                    onClick={() => void updateStatus(order.id, 'Completed')}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white"
                  >
                    Mark Completed & Award Loyalty
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
