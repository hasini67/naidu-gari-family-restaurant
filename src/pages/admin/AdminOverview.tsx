import { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Gift,
  ShoppingBag,
  Star,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../../lib/api';

interface OverviewResponse {
  stats: {
    totalCustomers: number;
    totalLeads: number;
    optedInLeads: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    totalLoyaltyCredits: number;
    rewardsRedeemed: number;
    avgFeedbackRating: number;
    totalFeedback: number;
    totalMenuItems: number;
  };
  charts: {
    orderStatusChart: Array<{ name: string; value: number }>;
    dailyOrdersChart: Array<{ date: string; orders: number; revenue: number }>;
  };
  whatsappCloudConfigured: boolean;
}

export default function AdminOverview() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<OverviewResponse>('/api/admin/overview', {}, true)
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !data) {
    return <div className="py-12 text-center text-sm text-[#6B5446]">Loading analytics...</div>;
  }

  const statCards = [
    { label: 'Total Customers', value: data.stats.totalCustomers, icon: Users, color: 'text-[#E87524]' },
    { label: 'Total Leads', value: `${data.stats.totalLeads} (${data.stats.optedInLeads} opt-in)`, icon: UserCheck, color: 'text-emerald-700' },
    { label: 'Total Orders', value: data.stats.totalOrders, icon: ShoppingBag, color: 'text-[#33251D]' },
    { label: 'Pending Orders', value: data.stats.pendingOrders, icon: Clock, color: 'text-amber-700' },
    { label: 'Completed Orders', value: data.stats.completedOrders, icon: CheckCircle2, color: 'text-emerald-700' },
    { label: 'Active Loyalty Credits', value: data.stats.totalLoyaltyCredits, icon: Award, color: 'text-[#C95719]' },
    { label: 'Rewards Redeemed', value: data.stats.rewardsRedeemed, icon: Gift, color: 'text-purple-700' },
    {
      label: 'Avg Feedback Rating',
      value: `${data.stats.avgFeedbackRating || '0.0'}/5 (${data.stats.totalFeedback})`,
      icon: Star,
      color: 'text-[#E87524]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl font-bold text-[#33251D]">Dashboard Overview</h2>
          <p className="text-xs text-[#6B5446]">
            Live operational metrics across orders, leads, loyalty credits, and guest feedback.
          </p>
        </div>
        <span
          className={`rounded-full px-3.5 py-1 text-xs font-bold ${
            data.whatsappCloudConfigured
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-900'
          }`}
        >
          {data.whatsappCloudConfigured
            ? 'WhatsApp Cloud API: Connected'
            : 'WhatsApp Mode: Click-to-WhatsApp Fallback'}
        </span>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-[#E87524]/15 bg-white p-5 shadow-xs flex items-center justify-between"
          >
            <div>
              <p className="text-xs font-semibold text-[#6B5446]">{s.label}</p>
              <p className="mt-1 text-2xl font-extrabold text-[#33251D]">{s.value}</p>
            </div>
            <div className={`rounded-xl bg-[#FFF8ED] p-3 ${s.color}`}>
              <s.icon className="h-5 w-5" />
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E87524]/15 bg-white p-5 shadow-xs">
          <h3 className="font-display text-xl font-bold text-[#33251D] mb-4">
            Orders by Status
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.charts.orderStatusChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0e4d4" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#E87524" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E87524]/15 bg-white p-5 shadow-xs">
          <h3 className="font-display text-xl font-bold text-[#33251D] mb-4">
            Daily Pickup Revenue (₹)
          </h3>
          {data.charts.dailyOrdersChart.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-xs text-[#6B5446]">
              Pickup order revenue chart will populate as orders arrive.
            </div>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.charts.dailyOrdersChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0e4d4" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#C95719" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
