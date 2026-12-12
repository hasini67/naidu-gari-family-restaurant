import { Link } from 'react-router-dom';
import {
  Award,
  ChefHat,
  Clock,
  ExternalLink,
  Flame,
  Gift,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  Star,
  Users,
  Utensils,
} from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { buildWhatsAppUrl } from '../../shared/validation';
import FoodCard from '../components/FoodCard';

export default function HomePage() {
  const { settings, categories, popularItems, todaysSpecial, gallery, approvedFeedback } =
    useRestaurant();

  const catNameById = new Map(categories.map((c) => [c.id, c.name]));

  const heroWaUrl = buildWhatsAppUrl(
    settings.whatsappNumber,
    `Hello ${settings.name}! I would like to enquire about today's menu and place an order.`,
  );

  const mapEmbedUrl = `https://www.google.com/maps?q=${encodeURIComponent(
    `${settings.name}, ${settings.address}`,
  )}&output=embed`;

  return (
    <div className="bg-[#FFF8ED]">
      {/* B. HERO SECTION */}
      <section className="relative overflow-hidden bg-[#24150E] text-[#FFF8ED]">
        <div className="absolute inset-0">
          <img
            src={settings.heroImageUrl || '/images/food/hero-biryani-feast.jpg'}
            alt="Authentic Andhra cuisine and biryani spread"
            className="h-full w-full object-cover opacity-55"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#1D100A]/95 via-[#2B1810]/80 to-[#2B1810]/45" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-28 lg:px-8">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-[#FFC857]/40 bg-[#33251D]/80 px-4 py-1.5 text-xs font-semibold text-[#FFC857] backdrop-blur-sm">
              <Star className="h-3.5 w-3.5 fill-[#FFC857] text-[#FFC857]" />
              <span>
                {settings.googleRating}/5 Google Rating (~{settings.googleReviewCount.toLocaleString()} reviews)
              </span>
              <span className="text-[#FFF8ED]/40">•</span>
              <span>Approx. ₹{settings.approxPriceForTwo} for two</span>
            </div>

            <h1 className="font-display text-4xl font-bold tracking-wide text-[#FFF8ED] sm:text-5xl lg:text-6xl leading-tight">
              {settings.name.toUpperCase()}
            </h1>

            <p className="font-display text-xl sm:text-2xl italic text-[#FFC857]">
              {settings.tagline}
            </p>

            <p className="max-w-2xl text-base sm:text-lg leading-relaxed text-[#FFF8ED]/90">
              {settings.heroDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                to="/menu"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#E87524] to-[#C95719] px-6 py-3.5 text-sm font-bold text-white shadow-lg hover:brightness-110 transition"
              >
                <Utensils className="h-4 w-4" />
                Explore Our Menu
              </Link>

              <a
                href={heroWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-3.5 text-sm font-bold text-[#0E2918] shadow-lg hover:brightness-105 transition"
              >
                <MessageCircle className="h-4 w-4" />
                Order on WhatsApp
              </a>

              <a
                href={settings.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-[#FFC857]/50 bg-[#33251D]/70 px-6 py-3.5 text-sm font-bold text-[#FFC857] hover:bg-[#FFC857] hover:text-[#33251D] transition"
              >
                <MapPin className="h-4 w-4" />
                Get Directions
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* C. RESTAURANT HIGHLIGHTS */}
      <section className="relative -mt-8 z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Flame,
              title: 'Andhra Specialities',
              desc: 'Rich coastal & traditional Andhra spice profiles crafted for authentic taste.',
            },
            {
              icon: Sparkles,
              title: 'Delicious Biryani',
              desc: 'Fragrant Chicken Biryani, Veg Biryani, and festive dum preparations.',
            },
            {
              icon: ChefHat,
              title: 'Freshly Prepared Food',
              desc: 'Cooked fresh to order across Indian curries, seafood, and Chinese starters.',
            },
            {
              icon: Users,
              title: 'Family Dining',
              desc: 'Welcoming atmosphere for families, friends, and celebratory meals in Rajahmundry.',
            },
          ].map((h) => (
            <div
              key={h.title}
              className="flex items-start gap-4 rounded-2xl border border-[#E87524]/20 bg-[#FFFDF8] p-5 shadow-warm"
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFF8ED] text-[#E87524] border border-[#FFC857]/50">
                <h.icon className="h-6 w-6" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-[#33251D]">{h.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#6B5446]">{h.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* D. ABOUT US */}
      <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <span className="inline-block rounded-full bg-[#E87524]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C95719]">
              About Us
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#33251D] leading-tight">
              A Warm Family Dining Destination in Prakasam Nagar, Rajahmundry
            </h2>
            <p className="text-base leading-relaxed text-[#6B5446]">{settings.aboutSummary}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="rounded-2xl border border-[#E87524]/20 bg-white p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#C95719] mb-2">
                  Cuisines Served
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {settings.cuisines.map((c) => (
                    <span
                      key={c}
                      className="rounded-full bg-[#FFF8ED] border border-[#FFC857]/50 px-2.5 py-1 text-xs font-semibold text-[#33251D]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E87524]/20 bg-white p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#C95719] mb-2">
                  House Specialities
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {settings.specialities.map((s) => (
                    <span
                      key={s}
                      className="rounded-full bg-[#FFF8ED] border border-[#E87524]/25 px-2.5 py-1 text-xs font-semibold text-[#33251D]"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/loyalty"
                className="inline-flex items-center gap-2 rounded-xl bg-[#33251D] px-5 py-3 text-sm font-bold text-[#FFC857] hover:bg-[#33251D]/90 transition"
              >
                <Award className="h-4 w-4" />
                Every {settings.loyaltyMealsTarget}th Meal Free Loyalty
              </Link>
              <Link
                to="/order"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#C95719] hover:underline"
              >
                Pre-order for Quick Pickup →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative overflow-hidden rounded-3xl border-4 border-[#FFC857]/40 bg-[#33251D] shadow-2xl">
              <img
                src="/images/food/festival-specials.jpg"
                alt="Traditional Andhra dining meal spread"
                loading="lazy"
                className="w-full h-80 sm:h-96 object-cover"
              />
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 text-white">
                <p className="text-xs font-bold uppercase tracking-widest text-[#FFC857]">
                  Representative Culinary Presentation
                </p>
                <p className="mt-1 font-display text-2xl font-bold">
                  Approx. ₹{settings.approxPriceForTwo} for Two • Lunch & Dinner Daily
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* F. TODAY'S SPECIAL (Editable via Admin) */}
      {todaysSpecial && (
        <section className="bg-gradient-to-r from-[#33251D] via-[#4A2512] to-[#33251D] py-14 text-[#FFF8ED]">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-center rounded-3xl border border-[#FFC857]/35 bg-white/5 p-6 sm:p-10 backdrop-blur-sm">
              <div className="lg:col-span-5 overflow-hidden rounded-2xl border border-[#FFC857]/30 bg-[#24150E]">
                <img
                  src={todaysSpecial.imageUrl || '/images/food/hero-biryani-feast.jpg'}
                  alt={todaysSpecial.dishName}
                  className="h-64 sm:h-72 w-full object-cover"
                />
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#FFC857] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#33251D]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Today’s Special Offer
                </div>

                <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#FFF8ED]">
                  {todaysSpecial.dishName}
                </h2>

                <p className="text-sm sm:text-base leading-relaxed text-[#FFF8ED]/85">
                  {todaysSpecial.description}
                </p>

                <div className="flex flex-wrap items-baseline gap-4">
                  <span className="text-3xl font-extrabold text-[#FFC857]">
                    ₹{todaysSpecial.specialPrice}
                  </span>
                  {todaysSpecial.originalPrice > todaysSpecial.specialPrice && (
                    <>
                      <span className="text-lg text-[#FFF8ED]/50 line-through">
                        ₹{todaysSpecial.originalPrice}
                      </span>
                      <span className="rounded-full bg-[#E87524] px-3 py-0.5 text-xs font-bold text-white">
                        Save ₹{todaysSpecial.originalPrice - todaysSpecial.specialPrice}
                      </span>
                    </>
                  )}
                </div>

                <p className="text-xs text-[#FFC857]/80">
                  Valid from {todaysSpecial.startDate} to {todaysSpecial.endDate}
                </p>

                <div className="flex flex-wrap gap-3 pt-2">
                  <a
                    href={buildWhatsAppUrl(
                      settings.whatsappNumber,
                      `Hello ${settings.name}! I would like to enquire about Today's Special: ${todaysSpecial.dishName} (₹${todaysSpecial.specialPrice}).`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-bold text-[#0E2918]"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Order Special on WhatsApp
                  </a>
                  <Link
                    to="/menu"
                    className="inline-flex items-center gap-2 rounded-full border border-[#FFC857]/50 px-5 py-2.5 text-sm font-bold text-[#FFC857] hover:bg-[#FFC857] hover:text-[#33251D] transition"
                  >
                    Browse Full Menu
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* E. POPULAR DISHES */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-block rounded-full bg-[#E87524]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C95719]">
              Guest Favourites
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#33251D]">
              Popular Dishes
            </h2>
            <p className="mt-1 text-sm text-[#6B5446]">
              Sample dishes from publicly listed items (marked for owner verification) — add to cart for pickup or WhatsApp enquiry.
            </p>
          </div>
          <Link
            to="/menu"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#33251D] px-5 py-2.5 text-sm font-bold text-[#FFF8ED] hover:bg-[#C95719] transition self-start sm:self-auto"
          >
            View All 18 Categories →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {popularItems.map((item) => (
            <FoodCard
              key={item.id}
              item={item}
              categoryName={catNameById.get(item.categoryId)}
            />
          ))}
        </div>
      </section>

      {/* LOYALTY & BIRTHDAY BANNER */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-[#E87524]/25 bg-gradient-to-br from-[#FFFDF8] to-[#FFEAD1] p-7 shadow-warm flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E87524] px-3 py-1 text-xs font-bold text-white">
                <Award className="h-3.5 w-3.5" />
                Loyalty Program
              </div>
              <h3 className="font-display text-3xl font-bold text-[#33251D]">
                Every {settings.loyaltyMealsTarget}th Meal Free
              </h3>
              <p className="text-sm text-[#6B5446]">
                Register with your mobile number, collect 1 loyalty credit for each verified completed meal, and unlock a free meal reward on your 10th visit.
              </p>
            </div>
            <div>
              <Link
                to="/loyalty"
                className="inline-flex items-center gap-2 rounded-full bg-[#33251D] px-5 py-2.5 text-sm font-bold text-[#FFC857] hover:bg-[#C95719] hover:text-white transition"
              >
                Check My Loyalty Credits →
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-[#FFC857]/50 bg-gradient-to-br from-[#33251D] to-[#4E2A17] p-7 text-[#FFF8ED] shadow-warm flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#FFC857] px-3 py-1 text-xs font-bold text-[#33251D]">
                <Gift className="h-3.5 w-3.5" />
                Birthday Celebration
              </div>
              <h3 className="font-display text-3xl font-bold text-[#FFC857]">
                Special {settings.birthdayDiscountPercent}% Birthday Discount
              </h3>
              <p className="text-sm text-[#FFF8ED]/85">
                Share your birthday when joining our Foodie Family or Loyalty club to receive an automatic birthday coupon valid for {settings.birthdayCouponValidityDays} days.
              </p>
            </div>
            <div>
              <Link
                to="/loyalty"
                className="inline-flex items-center gap-2 rounded-full bg-[#FFC857] px-5 py-2.5 text-sm font-bold text-[#33251D] hover:brightness-105 transition"
              >
                Claim or View Birthday Coupon →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* G. CUSTOMER REVIEWS (Verified Google Listing + Approved Feedback Only) */}
      <section id="reviews" className="bg-[#FFFDF8] border-y border-[#E87524]/15 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-3xl border border-[#E87524]/20 bg-[#FFF8ED] p-8 shadow-card">
            <div className="space-y-2">
              <span className="inline-block rounded-full bg-[#FFC857]/40 px-3 py-1 text-xs font-bold text-[#33251D]">
                Verified Public Listing Summary
              </span>
              <div className="flex items-center gap-3">
                <span className="font-display text-5xl font-bold text-[#33251D]">
                  {settings.googleRating}
                </span>
                <div>
                  <div className="flex items-center gap-1 text-[#E87524]">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`h-5 w-5 ${
                          idx < 4 ? 'fill-[#E87524]' : 'fill-[#FFC857]/60'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm font-semibold text-[#6B5446] mt-0.5">
                    4.4 / 5 on Google (approximately {settings.googleReviewCount.toLocaleString()} reviews in the available listing)
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <a
                href={settings.googleReviewsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#E87524] px-5 py-3 text-sm font-bold text-white shadow hover:bg-[#C95719] transition"
              >
                View Google Reviews
                <ExternalLink className="h-4 w-4" />
              </a>
              <Link
                to="/feedback"
                className="inline-flex items-center gap-2 rounded-full border border-[#33251D]/20 bg-white px-5 py-3 text-sm font-bold text-[#33251D] hover:border-[#E87524] transition"
              >
                Share Your Feedback
              </Link>
            </div>
          </div>

          {approvedFeedback.length > 0 && (
            <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
              {approvedFeedback.map((fb) => (
                <div
                  key={fb.id}
                  className="rounded-2xl border border-[#E87524]/15 bg-white p-5 shadow-xs space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-[#33251D]">{fb.customerName}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E87524]">
                      <Star className="h-3.5 w-3.5 fill-[#E87524]" />
                      {fb.overallRating}/5
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#6B5446]">“{fb.comments}”</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* H. GALLERY PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-block rounded-full bg-[#E87524]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C95719]">
              Gallery
            </span>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-[#33251D]">
              Dishes & Dining Showcase
            </h2>
            <p className="mt-1 text-sm text-[#6B5446]">
              Representative dish visuals are labeled clearly; real restaurant interior, exterior, and kitchen photos can be uploaded by the owner in Admin.
            </p>
          </div>
          <Link
            to="/gallery"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#33251D]/20 bg-white px-5 py-2.5 text-sm font-bold text-[#33251D] hover:border-[#E87524] transition"
          >
            Open Full Gallery →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {gallery.slice(0, 5).map((img) => (
            <Link
              key={img.id}
              to="/gallery"
              className="group relative overflow-hidden rounded-2xl border border-[#E87524]/20 bg-[#33251D] aspect-[4/3]"
            >
              <img
                src={img.imageUrl}
                alt={img.title}
                loading="lazy"
                className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-3 flex flex-col justify-end text-white">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#FFC857]">
                  {img.category} {img.isOwnerPhoto ? '• Restaurant Photo' : '• Representative'}
                </span>
                <p className="text-xs font-semibold line-clamp-1">{img.title}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* I. LOCATION & OPENING HOURS + GOOGLE MAPS */}
      <section id="contact" className="bg-[#FFFDF8] border-t border-[#E87524]/15 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl border border-[#E87524]/20 bg-[#FFF8ED] p-7 shadow-card space-y-6">
              <div className="space-y-4">
                <span className="inline-block rounded-full bg-[#E87524]/15 px-3.5 py-1 text-xs font-bold uppercase tracking-widest text-[#C95719]">
                  Visit Us
                </span>
                <h2 className="font-display text-3xl font-bold text-[#33251D]">
                  Location & Opening Hours
                </h2>

                <div className="flex items-start gap-3">
                  <MapPin className="h-5 w-5 text-[#E87524] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#C95719]">
                      Address
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#33251D]">{settings.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 text-[#E87524] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#C95719]">
                      Opening Hours ({settings.openingDays})
                    </p>
                    <p className="mt-1 text-sm text-[#33251D]">
                      <strong>Lunch:</strong> {settings.lunchHours}
                    </p>
                    <p className="text-sm text-[#33251D]">
                      <strong>Dinner:</strong> {settings.dinnerHours}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-[#E87524] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-[#C95719]">
                      Phone & WhatsApp
                    </p>
                    <p className="mt-1 text-base font-bold text-[#33251D]">{settings.phone}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <a
                  href={settings.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#E87524] px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-[#C95719] transition"
                >
                  <MapPin className="h-4 w-4" />
                  Get Directions
                </a>
                <a
                  href={`tel:${settings.phone.replace(/\s+/g, '')}`}
                  className="inline-flex items-center gap-2 rounded-full border border-[#33251D]/20 bg-white px-5 py-2.5 text-sm font-bold text-[#33251D] hover:border-[#E87524] transition"
                >
                  <Phone className="h-4 w-4" />
                  Call Now
                </a>
              </div>
            </div>

            <div className="lg:col-span-7 overflow-hidden rounded-3xl border border-[#E87524]/20 shadow-card min-h-[360px] bg-[#E8DFD1]">
              <iframe
                title="Naidu Gari Family Restaurant Google Map"
                src={mapEmbedUrl}
                className="h-full w-full min-h-[360px] border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
