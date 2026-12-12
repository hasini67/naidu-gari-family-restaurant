import { useState } from 'react';
import { MessageCircle, X, Send, ShoppingBag } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { useCart } from '../context/CartContext';
import { buildWhatsAppUrl } from '../../shared/validation';

export default function FloatingWhatsApp() {
  const { settings } = useRestaurant();
  const { items, subtotal } = useCart();
  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [pickupPreference, setPickupPreference] = useState('Takeaway / Pickup');
  const [customNote, setCustomNote] = useState('');

  const buildMessage = () => {
    const lines: string[] = [
      `Hello ${settings.name}! I would like to enquire about the following:`,
    ];
    if (customerName.trim()) {
      lines.push(`Name: ${customerName.trim()}`);
    }
    if (pickupPreference) {
      lines.push(`Preference: ${pickupPreference}`);
    }
    if (items.length > 0) {
      lines.push('');
      lines.push('Selected Items:');
      for (const ci of items) {
        lines.push(`- ${ci.menuItem.name} x ${ci.quantity} (₹${ci.menuItem.price * ci.quantity})`);
      }
      lines.push(`Estimated Subtotal: ₹${subtotal}`);
    }
    if (customNote.trim()) {
      lines.push('');
      lines.push(`Note: ${customNote.trim()}`);
    }
    return lines.join('\n');
  };

  const waHref = buildWhatsAppUrl(settings.whatsappNumber, buildMessage());

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-80 sm:w-96 rounded-2xl border border-[#E87524]/25 bg-[#FFFDF8] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4">
          <div className="flex items-center justify-between bg-[#1F7A44] px-4 py-3 text-white">
            <div className="flex items-center gap-2">
              <MessageCircle className="h-5 w-5" />
              <div>
                <p className="text-sm font-bold leading-tight">WhatsApp Enquiry & Order</p>
                <p className="text-[11px] text-white/80">{settings.phone}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close WhatsApp widget"
              className="rounded-full p-1 hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4 space-y-3 text-sm">
            {items.length > 0 ? (
              <div className="rounded-xl bg-[#FFF8ED] border border-[#E87524]/20 p-3">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#C95719] mb-1.5">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {items.length} Dish(es) in your cart (₹{subtotal})
                </p>
                <ul className="space-y-1 text-xs text-[#33251D] max-h-24 overflow-y-auto">
                  {items.map((ci) => (
                    <li key={ci.menuItem.id} className="flex justify-between">
                      <span>
                        {ci.menuItem.name} × {ci.quantity}
                      </span>
                      <span className="font-semibold">₹{ci.menuItem.price * ci.quantity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-xs text-[#6B5446]">
                Enquire about today’s specials, family dining tables, or pickup dishes directly on WhatsApp.
              </p>
            )}

            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your Name (optional)"
              className="w-full rounded-lg border border-[#33251D]/15 bg-white px-3 py-2 text-xs focus:border-[#E87524] focus:outline-none"
            />

            <select
              value={pickupPreference}
              onChange={(e) => setPickupPreference(e.target.value)}
              className="w-full rounded-lg border border-[#33251D]/15 bg-white px-3 py-2 text-xs focus:border-[#E87524] focus:outline-none"
            >
              <option value="Takeaway / Pickup">Takeaway / Pickup</option>
              <option value="Family Dine-In Enquiry">Family Dine-In Enquiry</option>
              <option value="Menu / Price Enquiry">Menu / Price Enquiry</option>
            </select>

            <textarea
              rows={2}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Any specific dish or timing preference..."
              className="w-full rounded-lg border border-[#33251D]/15 bg-white px-3 py-2 text-xs focus:border-[#E87524] focus:outline-none"
            />

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-sm font-bold text-[#0E2918] shadow hover:brightness-105 transition"
            >
              <Send className="h-4 w-4" />
              Open WhatsApp Chat
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label="Chat on WhatsApp"
        className="group flex items-center gap-2.5 rounded-full bg-[#25D366] px-4 py-3 text-sm font-bold text-[#0E2918] shadow-xl hover:scale-105 transition-transform"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="hidden sm:inline">WhatsApp Order</span>
        {items.length > 0 && (
          <span className="rounded-full bg-[#0E2918] px-2 py-0.5 text-[11px] font-bold text-white">
            {items.length}
          </span>
        )}
      </button>
    </div>
  );
}
