import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Camera,
  Clock,
  ExternalLink,
  Globe,
  LogOut,
  Menu as MenuIcon,
  MessageSquareHeart,
  QrCode,
  Send,
  Settings,
  ShoppingBag,
  Sparkles,
  UserCheck,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { apiRequest, setAdminToken } from '../../lib/api';
import AdminLogin from './AdminLogin';
import AdminOverview from './AdminOverview';
import AdminMenuManager from './AdminMenuManager';
import AdminOrdersManager from './AdminOrdersManager';
import {
  AdminFestivalCampaigns,
  AdminLeadsManager,
  AdminLoyaltyAndCustomers,
} from './AdminMarketingAndLoyalty';
import {
  AdminFeedbackManager,
  AdminGalleryManager,
  AdminQrCodeGenerator,
  AdminSettingsManager,
  AdminTodaysSpecialManager,
} from './AdminOperationsAndQr';

type AdminTab =
  | 'overview'
  | 'menu'
  | 'special'
  | 'gallery'
  | 'leads'
  | 'campaigns'
  | 'loyalty'
  | 'customers'
  | 'orders'
  | 'feedback'
  | 'qr'
  | 'restaurant'
  | 'hours'
  | 'website';

const NAV_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: '1. Overview', icon: BarChart3 },
  { id: 'menu', label: '2. Menu Management', icon: UtensilsCrossed },
  { id: 'special', label: "3. Today's Special", icon: Sparkles },
  { id: 'gallery', label: '4. Gallery Management', icon: Camera },
  { id: 'leads', label: '5. Customer Leads', icon: UserCheck },
  { id: 'campaigns', label: '6. Festival Campaigns', icon: Send },
  { id: 'loyalty', label: '7. Loyalty Program', icon: Award },
  { id: 'customers', label: '8. Customer Management', icon: Users },
  { id: 'orders', label: '9. Online Orders', icon: ShoppingBag },
  { id: 'feedback', label: '10. Feedback Management', icon: MessageSquareHeart },
  { id: 'qr', label: '11. QR Code Generator', icon: QrCode },
  { id: 'restaurant', label: '12. Restaurant Settings', icon: Settings },
  { id: 'hours', label: '13. Opening Hours', icon: Clock },
  { id: 'website', label: '14. Website Settings', icon: Globe },
];

export default function AdminDashboardPage() {
  const [admin, setAdmin] = useState<{
    id: number;
    email: string;
    name: string;
    role: string;
  } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    apiRequest<{ admin: typeof admin }>('/api/admin/me', {}, true)
      .then((res) => setAdmin(res.admin))
      .catch(() => setAdmin(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogout = async () => {
    await apiRequest('/api/admin/logout', { method: 'POST' }, true).catch(() => {});
    setAdminToken(null);
    setAdmin(null);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FFF8ED] text-sm text-[#6B5446]">
        Checking admin session...
      </div>
    );
  }

  if (!admin) {
    return <AdminLogin onSuccess={(a) => setAdmin(a)} />;
  }

  return (
    <div className="min-h-screen bg-[#FFF8ED] flex flex-col lg:flex-row">
      {/* Mobile Admin Topbar */}
      <div className="lg:hidden flex items-center justify-between bg-[#33251D] px-4 py-3 text-[#FFF8ED]">
        <span className="font-display text-xl font-bold text-[#FFC857]">Naidu Gari Admin</span>
        <button
          type="button"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="rounded-lg p-1.5 hover:bg-white/10"
        >
          <MenuIcon className="h-6 w-6" />
        </button>
      </div>

      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'block' : 'hidden'
        } lg:block w-full lg:w-72 shrink-0 bg-[#33251D] text-[#FFF8ED] flex flex-col justify-between p-4`}
      >
        <div className="space-y-4">
          <div className="px-2 pt-2 pb-3 border-b border-[#FFF8ED]/15">
            <p className="font-display text-2xl font-bold text-[#FFC857]">Naidu Gari Admin</p>
            <p className="text-[11px] text-[#FFF8ED]/70 truncate">Signed in as {admin.email}</p>
          </div>

          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                    active
                      ? 'bg-[#E87524] text-white shadow'
                      : 'text-[#FFF8ED]/80 hover:bg-white/10 hover:text-[#FFC857]'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 pt-4 border-t border-[#FFF8ED]/15 space-y-2">
          <Link
            to="/"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#FFC857]/40 py-2 text-xs font-bold text-[#FFC857] hover:bg-[#FFC857] hover:text-[#33251D] transition"
          >
            View Live Website <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/10 py-2 text-xs font-bold text-white hover:bg-red-600 transition"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-8 overflow-y-auto">
        {activeTab === 'overview' && <AdminOverview />}
        {activeTab === 'menu' && <AdminMenuManager />}
        {activeTab === 'special' && <AdminTodaysSpecialManager />}
        {activeTab === 'gallery' && <AdminGalleryManager />}
        {activeTab === 'leads' && <AdminLeadsManager />}
        {activeTab === 'campaigns' && <AdminFestivalCampaigns />}
        {activeTab === 'loyalty' && <AdminLoyaltyAndCustomers mode="loyalty" />}
        {activeTab === 'customers' && <AdminLoyaltyAndCustomers mode="customers" />}
        {activeTab === 'orders' && <AdminOrdersManager />}
        {activeTab === 'feedback' && <AdminFeedbackManager />}
        {activeTab === 'qr' && <AdminQrCodeGenerator />}
        {activeTab === 'restaurant' && <AdminSettingsManager section="restaurant" />}
        {activeTab === 'hours' && <AdminSettingsManager section="hours" />}
        {activeTab === 'website' && <AdminSettingsManager section="website" />}
      </main>
    </div>
  );
}
