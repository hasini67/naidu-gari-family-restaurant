import { Link } from 'react-router-dom';
import {
  Clock,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  UtensilsCrossed,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { buildWhatsAppUrl } from '../../shared/validation';

export default function Footer() {
  const { settings, categories } = useRestaurant();
  const waQuickUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.name}! I would like to enquire about dining / takeaway.`,
  );

  return (
    <footer className="bg-[#33251D] text-[#FFF8ED] border-t-4 border-[#E87524]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#E87524] to-[#FFC857] text-[#33251D]">
                <UtensilsCrossed className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-bold text-[#FFC857]">{settings.name}</h3>
                <p className="text-xs text-[#FFF8ED]/70">Rajamahendravaram, Andhra Pradesh</p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-[#FFF8ED]/80">
              {settings.heroDescription}
            </p>
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFC857]/15 px-3 py-1 text-xs font-semibold text-[#FFC857]">
              Approx. ₹{settings.approxPriceForTwo} for two • ★ {settings.googleRating}/5 ({settings.googleReviewCount.toLocaleString()} reviews)
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="font-display text-xl font-bold text-[#FFC857] mb-4">Quick Links</h4>
            <ul className="space-y-2.5 text-sm text-[#FFF8ED]/80">
              <li>
                <Link to="/" className="hover:text-[#FFC857] transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/menu" className="hover:text-[#FFC857] transition-colors">
                  Full Digital Menu
                </Link>
              </li>
              <li>
                <Link to="/order" className="hover:text-[#FFC857] transition-colors">
                  Online Pickup Pre-Order
                </Link>
              </li>
              <li>
                <Link to="/gallery" className="hover:text-[#FFC857] transition-colors">
                  Photo Gallery
                </Link>
              </li>
              <li>
                <Link to="/loyalty" className="hover:text-[#FFC857] transition-colors">
                  Loyalty & Birthday Rewards
                </Link>
              </li>
              <li>
                <Link to="/feedback" className="hover:text-[#FFC857] transition-colors">
                  Customer Feedback
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#FFC857] transition-colors">
                  Owner Admin Dashboard
                </Link>
              </li>
            </ul>
          </div>

          {/* Menu Categories */}
          <div>
            <h4 className="font-display text-xl font-bold text-[#FFC857] mb-4">Menu Categories</h4>
            <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-[#FFF8ED]/80">
              {categories.slice(0, 12).map((cat) => (
                <Link
                  key={cat.id}
                  to={`/menu?category=${cat.id}`}
                  className="hover:text-[#FFC857] truncate transition-colors"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
            <Link
              to="/menu"
              className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#FFC857] hover:underline"
            >
              View all {categories.length || 18} categories →
            </Link>
          </div>

          {/* Contact & Hours */}
          <div className="space-y-3 text-sm text-[#FFF8ED]/85">
            <h4 className="font-display text-xl font-bold text-[#FFC857] mb-4">Visit & Contact</h4>
            <div className="flex items-start gap-2.5">
              <MapPin className="h-4 w-4 text-[#E87524] shrink-0 mt-1" />
              <p className="leading-relaxed text-xs">{settings.address}</p>
            </div>
            <div className="flex items-center gap-2.5">
              <Phone className="h-4 w-4 text-[#E87524] shrink-0" />
              <a
                href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                className="font-semibold hover:text-[#FFC857]"
              >
                {settings.phone}
              </a>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="h-4 w-4 text-[#E87524] shrink-0 mt-1" />
              <div className="text-xs space-y-0.5">
                <p className="font-semibold text-[#FFC857]">{settings.openingDays}</p>
                <p>Lunch: {settings.lunchHours}</p>
                <p>Dinner: {settings.dinnerHours}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={waQuickUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-3.5 py-1.5 text-xs font-bold text-[#0E2918] hover:brightness-105"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
              <a
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FFC857] px-3.5 py-1.5 text-xs font-bold text-[#33251D] hover:brightness-105"
              >
                Directions
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            {(settings.socialInstagram || settings.socialFacebook) && (
              <div className="flex gap-3 pt-1 text-xs text-[#FFC857]">
                {settings.socialInstagram && (
                  <a href={settings.socialInstagram} target="_blank" rel="noopener noreferrer" className="underline">
                    Instagram
                  </a>
                )}
                {settings.socialFacebook && (
                  <a href={settings.socialFacebook} target="_blank" rel="noopener noreferrer" className="underline">
                    Facebook
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="mt-12 border-t border-[#FFF8ED]/15 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FFF8ED]/60">
          <p>
            © {new Date().getFullYear()} {settings.name}, Rajahmundry. All rights reserved.
          </p>
          <p>
            Listed public business details & sample prices can be updated anytime by the owner in Admin.
          </p>
        </div>
      </div>
    </footer>
  );
}
