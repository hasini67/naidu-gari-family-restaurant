import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { RestaurantProvider } from './context/RestaurantContext';
import { CartProvider } from './context/CartContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import LeadCollectionPopup from './components/LeadCollectionPopup';
import CartDrawer from './components/CartDrawer';
import HomePage from './pages/HomePage';
import MenuPage from './pages/MenuPage';
import GalleryPage from './pages/GalleryPage';
import OrderPage from './pages/OrderPage';
import LoyaltyPage from './pages/LoyaltyPage';
import FeedbackPage from './pages/FeedbackPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

function AppLayout() {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col">
      {!isAdminRoute && <Navbar />}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/menu" element={<MenuPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/order" element={<OrderPage />} />
          <Route path="/loyalty" element={<LoyaltyPage />} />
          <Route path="/feedback" element={<FeedbackPage />} />
          <Route path="/admin/*" element={<AdminDashboardPage />} />
        </Routes>
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <FloatingWhatsApp />}
      {!isAdminRoute && <LeadCollectionPopup />}
      {!isAdminRoute && <CartDrawer />}
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <RestaurantProvider>
        <CartProvider>
          <AppLayout />
        </CartProvider>
      </RestaurantProvider>
    </BrowserRouter>
  );
}
