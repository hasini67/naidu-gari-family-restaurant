import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, ShoppingBag, UtensilsCrossed, Award, ShieldCheck } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { settings } = useRestaurant();
  const { totalItems, setDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleSectionLink = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate(`/${hash}`);
      setTimeout(() => {
        const el = document.getElementById(hash.replace('#', ''));
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      const el = document.getElementById(hash.replace('#', ''));
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E87524]/15 bg-[#FFF8ED]/95 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo + Name */}
        <Link to="/" className="flex items-center gap-3 group" onClick={() => setMobileOpen(false)}>
          {settings.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.name}
              className="h-11 w-11 rounded-xl object-cover border border-[#FFC857]"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#E87524] to-[#C95719] text-[#FFF8ED] shadow-md group-hover:scale-105 transition-transform">
              <UtensilsCrossed className="h-6 w-6" />
            </div>
          )}
          <div className="leading-tight">
            <span className="block font-display text-lg sm:text-xl font-bold tracking-tight text-[#33251D]">
              {settings.name}
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-widest text-[#C95719]">
              Rajahmundry • Andhra Pradesh
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[#33251D]">
          <Link to="/" className="hover:text-[#E87524] transition-colors">
            Home
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('#about')}
            className="hover:text-[#E87524] transition-colors"
          >
            About Us
          </button>
          <Link to="/menu" className="hover:text-[#E87524] transition-colors">
            Menu
          </Link>
          <Link to="/gallery" className="hover:text-[#E87524] transition-colors">
            Gallery
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('#reviews')}
            className="hover:text-[#E87524] transition-colors"
          >
            Reviews
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('#contact')}
            className="hover:text-[#E87524] transition-colors"
          >
            Contact
          </button>
          <Link
            to="/loyalty"
            className="inline-flex items-center gap-1 text-[#C95719] hover:text-[#E87524] transition-colors"
          >
            <Award className="h-4 w-4" />
            Loyalty
          </Link>
          <Link to="/feedback" className="hover:text-[#E87524] transition-colors">
            Feedback
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open pickup cart"
            className="relative inline-flex items-center gap-1.5 rounded-full border border-[#E87524]/30 bg-white px-3 py-2 text-sm font-semibold text-[#33251D] hover:border-[#E87524] hover:text-[#C95719] transition"
          >
            <ShoppingBag className="h-4 w-4 text-[#E87524]" />
            <span className="hidden sm:inline">Cart</span>
            {totalItems > 0 && (
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#E87524] px-1.5 text-xs font-bold text-white">
                {totalItems}
              </span>
            )}
          </button>

          <Link
            to="/order"
            className="hidden sm:inline-flex items-center rounded-full bg-gradient-to-r from-[#E87524] to-[#C95719] px-4 py-2 text-sm font-bold text-white shadow-md hover:shadow-lg hover:brightness-105 transition"
          >
            Order Now
          </Link>

          <Link
            to="/admin"
            title="Admin Dashboard"
            className="hidden xl:inline-flex items-center gap-1 rounded-full border border-[#33251D]/15 px-3 py-2 text-xs font-semibold text-[#6B5446] hover:bg-[#33251D] hover:text-[#FFF8ED] transition"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            Admin
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle Menu"
            className="lg:hidden rounded-lg p-2 text-[#33251D] hover:bg-[#E87524]/10"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E87524]/15 bg-[#FFF8ED] px-4 py-4 space-y-2">
          <div className="grid grid-cols-2 gap-2 text-sm font-semibold">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#E87524]/10"
            >
              Home
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('#about')}
              className="rounded-lg px-3 py-2 text-left hover:bg-[#E87524]/10"
            >
              About Us
            </button>
            <Link
              to="/menu"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#E87524]/10"
            >
              Full Menu
            </Link>
            <Link
              to="/gallery"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#E87524]/10"
            >
              Gallery
            </Link>
            <button
              type="button"
              onClick={() => handleSectionLink('#reviews')}
              className="rounded-lg px-3 py-2 text-left hover:bg-[#E87524]/10"
            >
              Reviews
            </button>
            <button
              type="button"
              onClick={() => handleSectionLink('#contact')}
              className="rounded-lg px-3 py-2 text-left hover:bg-[#E87524]/10"
            >
              Contact
            </button>
            <Link
              to="/loyalty"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-[#C95719] hover:bg-[#E87524]/10"
            >
              Loyalty Rewards
            </Link>
            <Link
              to="/feedback"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 hover:bg-[#E87524]/10"
            >
              Feedback
            </Link>
          </div>
          <div className="flex gap-2 pt-2">
            <Link
              to="/order"
              onClick={() => setMobileOpen(false)}
              className="flex-1 rounded-full bg-gradient-to-r from-[#E87524] to-[#C95719] py-2.5 text-center text-sm font-bold text-white shadow"
            >
              Order Now (Pickup)
            </Link>
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="rounded-full border border-[#33251D]/20 px-4 py-2.5 text-center text-sm font-semibold text-[#33251D]"
            >
              Admin
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
