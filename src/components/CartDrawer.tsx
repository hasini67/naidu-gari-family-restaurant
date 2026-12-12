import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X, MessageCircle } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useRestaurant } from '../context/RestaurantContext';
import { buildWhatsAppUrl } from '../../shared/validation';

export default function CartDrawer() {
  const { items, isDrawerOpen, setDrawerOpen, updateQuantity, removeItem, subtotal, clearCart } =
    useCart();
  const { settings } = useRestaurant();

  if (!isDrawerOpen) return null;

  const waOrderMessage = [
    `Hello ${settings.name}! I would like to enquire about these dishes:`,
    ...items.map(
      (i) => `- ${i.menuItem.name} x ${i.quantity} (₹${i.menuItem.price * i.quantity})`,
    ),
    `Estimated Subtotal: ₹${subtotal}`,
  ].join('\n');

  const waUrl = buildWhatsAppUrl(settings.whatsappNumber, waOrderMessage);

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-[#FFFDF8] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E87524]/15 px-5 py-4 bg-[#FFF8ED]">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#E87524]" />
            <h3 className="font-display text-2xl font-bold text-[#33251D]">Your Pickup Cart</h3>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-full p-1.5 hover:bg-[#E87524]/10 text-[#33251D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="mx-auto h-12 w-12 text-[#E87524]/40" />
              <p className="font-display text-2xl font-semibold text-[#33251D]">Your cart is empty</p>
              <p className="text-sm text-[#6B5446]">
                Browse our digital menu to add starters, biryanis, curries, and specials.
              </p>
              <Link
                to="/menu"
                onClick={() => setDrawerOpen(false)}
                className="inline-block rounded-full bg-[#E87524] px-5 py-2.5 text-sm font-bold text-white"
              >
                Explore Menu
              </Link>
            </div>
          ) : (
            items.map(({ menuItem, quantity }) => (
              <div
                key={menuItem.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-[#E87524]/15 bg-white p-3.5 shadow-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block h-3 w-3 rounded-xs border ${
                        menuItem.isVeg
                          ? 'border-green-700 bg-green-600'
                          : 'border-red-700 bg-red-600'
                      }`}
                    />
                    <p className="font-semibold text-sm text-[#33251D] truncate">{menuItem.name}</p>
                  </div>
                  <p className="text-xs text-[#6B5446] mt-0.5">₹{menuItem.price} each</p>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center rounded-full border border-[#E87524]/30 bg-[#FFF8ED]">
                    <button
                      type="button"
                      onClick={() => updateQuantity(menuItem.id, quantity - 1)}
                      className="p-1.5 text-[#33251D] hover:text-[#E87524]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-2 text-xs font-bold">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(menuItem.id, quantity + 1)}
                      className="p-1.5 text-[#33251D] hover:text-[#E87524]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="w-14 text-right text-sm font-bold text-[#33251D]">
                    ₹{menuItem.price * quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeItem(menuItem.id)}
                    aria-label="Remove item"
                    className="p-1 text-[#6B5446] hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#E87524]/15 bg-[#FFF8ED] p-5 space-y-3">
            <div className="flex items-center justify-between text-base font-bold text-[#33251D]">
              <span>Subtotal (Cash on Pickup)</span>
              <span className="text-xl text-[#C95719]">₹{subtotal}</span>
            </div>
            <div className="grid grid-cols-1 gap-2">
              <Link
                to="/order"
                onClick={() => setDrawerOpen(false)}
                className="w-full rounded-xl bg-gradient-to-r from-[#E87524] to-[#C95719] py-3 text-center text-sm font-bold text-white shadow-md hover:brightness-105"
              >
                Pre-Order for Pickup
              </Link>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] py-2.5 text-sm font-bold text-[#0E2918] hover:brightness-105"
              >
                <MessageCircle className="h-4 w-4" />
                Enquire on WhatsApp
              </a>
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-medium text-[#6B5446] hover:text-red-600 pt-1"
              >
                Clear Cart
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
