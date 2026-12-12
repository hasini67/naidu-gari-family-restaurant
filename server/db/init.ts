import bcrypt from 'bcryptjs';
import { count, eq } from 'drizzle-orm';
import {
  DEFAULT_RESTAURANT_INFO,
  FESTIVALS,
  MENU_CATEGORY_NAMES,
} from '../../shared/constants.js';
import { execRawSql, getDb, initDbConnection } from './index.js';
import {
  adminUsers,
  festivalCampaigns,
  galleryImages,
  menuCategories,
  menuItems,
  restaurantSettings,
  todaysSpecials,
} from './schema.js';

const DDL_STATEMENTS = `
CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS restaurant_settings (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL,
  hero_description TEXT NOT NULL,
  about_summary TEXT NOT NULL,
  address TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  cuisines JSONB NOT NULL,
  specialities JSONB NOT NULL,
  approx_price_for_two INTEGER NOT NULL DEFAULT 350,
  google_rating TEXT NOT NULL DEFAULT '4.4',
  google_review_count INTEGER NOT NULL DEFAULT 1738,
  google_maps_url TEXT NOT NULL,
  google_reviews_url TEXT NOT NULL,
  opening_days TEXT NOT NULL DEFAULT 'Monday to Sunday',
  lunch_hours TEXT NOT NULL DEFAULT '11:30 AM – 3:30 PM',
  dinner_hours TEXT NOT NULL DEFAULT '6:30 PM – 11:00 PM',
  public_site_url TEXT NOT NULL DEFAULT 'https://naidugarirestaurant.in',
  hero_image_url TEXT NOT NULL DEFAULT '/images/food/hero-biryani-feast.jpg',
  logo_url TEXT NOT NULL DEFAULT '',
  loyalty_meals_target INTEGER NOT NULL DEFAULT 10,
  birthday_discount_percent INTEGER NOT NULL DEFAULT 15,
  birthday_coupon_validity_days INTEGER NOT NULL DEFAULT 14,
  social_instagram TEXT NOT NULL DEFAULT '',
  social_facebook TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menu_categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS menu_categories_sort_idx ON menu_categories(sort_order);

CREATE TABLE IF NOT EXISTS menu_items (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price INTEGER NOT NULL,
  is_veg BOOLEAN NOT NULL DEFAULT TRUE,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_special_offer BOOLEAN NOT NULL DEFAULT FALSE,
  special_offer_label TEXT NOT NULL DEFAULT '',
  is_sample_unverified BOOLEAN NOT NULL DEFAULT FALSE,
  image_url TEXT NOT NULL DEFAULT '',
  is_representative_image BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS menu_items_category_idx ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS menu_items_available_idx ON menu_items(is_available);
CREATE INDEX IF NOT EXISTS menu_items_veg_idx ON menu_items(is_veg);

CREATE TABLE IF NOT EXISTS gallery_images (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  is_owner_photo BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS gallery_category_idx ON gallery_images(category);

CREATE TABLE IF NOT EXISTS todays_specials (
  id SERIAL PRIMARY KEY,
  dish_name TEXT NOT NULL,
  description TEXT NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  original_price INTEGER NOT NULL,
  special_price INTEGER NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  is_available BOOLEAN NOT NULL DEFAULT TRUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS todays_specials_active_idx ON todays_specials(is_active, is_available);

CREATE TABLE IF NOT EXISTS customer_leads (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  birthday TEXT,
  whatsapp_consent BOOLEAN NOT NULL DEFAULT FALSE,
  consent_timestamp TIMESTAMP NOT NULL,
  source TEXT NOT NULL DEFAULT 'popup',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS customer_leads_phone_uniq ON customer_leads(phone);
CREATE INDEX IF NOT EXISTS customer_leads_consent_idx ON customer_leads(whatsapp_consent);

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  birthday TEXT,
  whatsapp_consent BOOLEAN NOT NULL DEFAULT FALSE,
  consent_timestamp TIMESTAMP,
  loyalty_credits INTEGER NOT NULL DEFAULT 0,
  total_meals_completed INTEGER NOT NULL DEFAULT 0,
  total_orders INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS customers_phone_uniq ON customers(phone);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_code TEXT NOT NULL UNIQUE,
  customer_id INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  pickup_date TEXT NOT NULL,
  pickup_time TEXT NOT NULL,
  special_instructions TEXT NOT NULL DEFAULT '',
  subtotal INTEGER NOT NULL,
  payment_method TEXT NOT NULL DEFAULT 'Cash on Pickup',
  status TEXT NOT NULL DEFAULT 'Pending',
  loyalty_awarded BOOLEAN NOT NULL DEFAULT FALSE,
  rejection_reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS orders_phone_idx ON orders(phone);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders(status);
CREATE INDEX IF NOT EXISTS orders_created_idx ON orders(created_at);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  menu_item_id INTEGER REFERENCES menu_items(id) ON DELETE SET NULL,
  item_name TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL,
  line_total INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items(order_id);

CREATE TABLE IF NOT EXISTS loyalty_transactions (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  order_id INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  type TEXT NOT NULL,
  credits_delta INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  staff_name TEXT NOT NULL DEFAULT 'System',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS loyalty_tx_customer_idx ON loyalty_transactions(customer_id);

CREATE TABLE IF NOT EXISTS rewards (
  id SERIAL PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  reward_type TEXT NOT NULL,
  title TEXT NOT NULL,
  coupon_code TEXT NOT NULL UNIQUE,
  discount_percent INTEGER,
  status TEXT NOT NULL DEFAULT 'available',
  valid_from TEXT NOT NULL,
  valid_until TEXT NOT NULL,
  redeemed_at TIMESTAMP,
  redeemed_by_staff TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS rewards_customer_idx ON rewards(customer_id);
CREATE INDEX IF NOT EXISTS rewards_status_idx ON rewards(status);

CREATE TABLE IF NOT EXISTS festival_campaigns (
  id SERIAL PRIMARY KEY,
  festival_name TEXT NOT NULL,
  title TEXT NOT NULL,
  greeting_message TEXT NOT NULL,
  promo_offer TEXT NOT NULL DEFAULT '',
  scheduled_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Draft',
  target_audience_count INTEGER NOT NULL DEFAULT 0,
  delivered_count INTEGER NOT NULL DEFAULT 0,
  delivery_method TEXT NOT NULL DEFAULT 'click_to_whatsapp',
  last_attempt_note TEXT NOT NULL DEFAULT '',
  sent_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS festival_campaigns_festival_idx ON festival_campaigns(festival_name);

CREATE TABLE IF NOT EXISTS feedback (
  id SERIAL PRIMARY KEY,
  customer_name TEXT NOT NULL DEFAULT 'Anonymous Guest',
  phone TEXT NOT NULL DEFAULT '',
  food_rating INTEGER NOT NULL,
  service_rating INTEGER NOT NULL,
  cleanliness_rating INTEGER NOT NULL,
  overall_rating INTEGER NOT NULL,
  comments TEXT NOT NULL,
  would_recommend BOOLEAN NOT NULL DEFAULT TRUE,
  is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
  admin_response TEXT NOT NULL DEFAULT '',
  responded_at TIMESTAMP,
  is_public_approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS feedback_rating_idx ON feedback(overall_rating);
CREATE INDEX IF NOT EXISTS feedback_created_idx ON feedback(created_at);
`;

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function initializeDatabaseAndSeed(): Promise<void> {
  await initDbConnection();
  for (const stmt of DDL_STATEMENTS.split(';')) {
    const trimmed = stmt.trim();
    if (trimmed) {
      await execRawSql(trimmed);
    }
  }

  const db = getDb();

  // 1. Seed Admin User if none exists
  const [{ value: adminCount }] = await db.select({ value: count() }).from(adminUsers);
  if (Number(adminCount) === 0) {
    const email = process.env.ADMIN_DEFAULT_EMAIL || 'admin@naidugari.in';
    const password = process.env.ADMIN_DEFAULT_PASSWORD || 'NaiduGari@2026!';
    const passwordHash = await bcrypt.hash(password, 10);
    await db.insert(adminUsers).values({
      email,
      name: 'Restaurant Owner',
      passwordHash,
      role: 'owner',
    });
    console.log(`[seed] Created default admin user (${email})`);
  }

  // 2. Seed Restaurant Settings if none exists
  const [{ value: settingsCount }] = await db.select({ value: count() }).from(restaurantSettings);
  if (Number(settingsCount) === 0) {
    await db.insert(restaurantSettings).values({
      name: DEFAULT_RESTAURANT_INFO.name,
      tagline: DEFAULT_RESTAURANT_INFO.tagline,
      heroDescription: DEFAULT_RESTAURANT_INFO.heroDescription,
      aboutSummary: DEFAULT_RESTAURANT_INFO.aboutSummary,
      address: DEFAULT_RESTAURANT_INFO.address,
      phone: DEFAULT_RESTAURANT_INFO.phone,
      whatsappNumber: DEFAULT_RESTAURANT_INFO.whatsappNumber,
      cuisines: [...DEFAULT_RESTAURANT_INFO.cuisines],
      specialities: [...DEFAULT_RESTAURANT_INFO.specialities],
      approxPriceForTwo: DEFAULT_RESTAURANT_INFO.approxPriceForTwo,
      googleRating: DEFAULT_RESTAURANT_INFO.googleRating,
      googleReviewCount: DEFAULT_RESTAURANT_INFO.googleReviewCount,
      googleMapsUrl: DEFAULT_RESTAURANT_INFO.googleMapsUrl,
      googleReviewsUrl: DEFAULT_RESTAURANT_INFO.googleReviewsUrl,
      openingDays: DEFAULT_RESTAURANT_INFO.openingHours.days,
      lunchHours: DEFAULT_RESTAURANT_INFO.openingHours.lunch,
      dinnerHours: DEFAULT_RESTAURANT_INFO.openingHours.dinner,
      publicSiteUrl: process.env.PUBLIC_SITE_URL || DEFAULT_RESTAURANT_INFO.publicSiteUrl,
      heroImageUrl: '/images/food/hero-biryani-feast.jpg',
      logoUrl: '',
      loyaltyMealsTarget: DEFAULT_RESTAURANT_INFO.loyaltyMealsTarget,
      birthdayDiscountPercent: DEFAULT_RESTAURANT_INFO.birthdayDiscountPercent,
      birthdayCouponValidityDays: DEFAULT_RESTAURANT_INFO.birthdayCouponValidityDays,
    });
    console.log('[seed] Created default restaurant settings');
  }

  // 3. Seed all 18 Menu Categories
  for (let i = 0; i < MENU_CATEGORY_NAMES.length; i++) {
    const name = MENU_CATEGORY_NAMES[i];
    const existing = await db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.name, name))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(menuCategories).values({
        name,
        slug: slugify(name),
        description: `Authentic ${name} prepared fresh at Naidu Gari Family Restaurant.`,
        sortOrder: i + 1,
        isActive: true,
      });
    }
  }

  // 4. Seed only the 10 verified-source sample menu items (marked isSampleUnverified: true for owner verification)
  const [{ value: itemCount }] = await db.select({ value: count() }).from(menuItems);
  if (Number(itemCount) === 0) {
    const allCats = await db.select().from(menuCategories);
    const catByName = new Map(allCats.map((c) => [c.name, c.id]));

    const sampleItems = [
      {
        categoryName: 'Non-Veg Starters',
        name: 'Chicken 65',
        description: 'Crispy, spicy South Indian fried chicken starter tossed with curry leaves and green chillies.',
        price: 350,
        isVeg: false,
        isPopular: true,
        imageUrl: '/images/food/chicken-65.jpg',
      },
      {
        categoryName: 'Veg Main Course',
        name: 'Paneer Butter Masala',
        description: 'Soft cottage cheese cubes simmered in a rich, creamy tomato-cashew butter gravy.',
        price: 290,
        isVeg: true,
        isPopular: true,
        imageUrl: '/images/food/paneer-butter-masala.jpg',
      },
      {
        categoryName: 'Non-Veg Main Course',
        name: 'Butter Chicken',
        description: 'Tender tandoori-style chicken cooked in velvety spiced tomato butter gravy.',
        price: 350,
        isVeg: false,
        isPopular: true,
        imageUrl: '/images/food/butter-chicken.jpg',
      },
      {
        categoryName: 'Seafood Starters',
        name: 'Apollo Fish',
        description: 'Signature Andhra-style boneless fish fillets marinated in aromatic spices and tossed with curry leaves.',
        price: 350,
        isVeg: false,
        isPopular: true,
        imageUrl: '/images/food/apollo-fish.jpg',
      },
      {
        categoryName: 'Veg Starters',
        name: 'Chilli Paneer',
        description: 'Golden-fried paneer cubes tossed with bell peppers, onions, garlic, and spicy Indo-Chinese sauce.',
        price: 290,
        isVeg: true,
        isPopular: false,
        imageUrl: '/images/food/chilli-paneer.jpg',
      },
      {
        categoryName: 'Veg Starters',
        name: 'Veg Manchurian',
        description: 'Crispy vegetable dumplings glazed in tangy ginger-garlic soy sauce.',
        price: 290,
        isVeg: true,
        isPopular: false,
        imageUrl: '/images/food/veg-manchurian.jpg',
      },
      {
        categoryName: 'Soups',
        name: 'Veg Corn Soup',
        description: 'Comforting warm sweet corn soup simmered with finely chopped garden vegetables and cracked pepper.',
        price: 140,
        isVeg: true,
        isPopular: false,
        imageUrl: '/images/food/veg-corn-soup.jpg',
      },
      {
        categoryName: 'Seafood Starters',
        name: 'Chilli Fish',
        description: 'Crisp fish fillets wok-tossed with green chillies, spring onions, and savoury spices.',
        price: 350,
        isVeg: false,
        isPopular: true,
        imageUrl: '/images/food/chilli-fish.jpg',
      },
      {
        categoryName: 'Seafood Starters',
        name: 'Fish Manchurian',
        description: 'Crispy fish bites tossed in classic ginger-garlic Manchurian glaze.',
        price: 350,
        isVeg: false,
        isPopular: false,
        imageUrl: '/images/food/fish-manchurian.jpg',
      },
      {
        categoryName: 'Veg Starters',
        name: 'Ginger Mushroom',
        description: 'Fresh mushrooms sautéed with aromatic julienned ginger, garlic, and mild pepper seasoning.',
        price: 290,
        isVeg: true,
        isPopular: false,
        imageUrl: '/images/food/ginger-mushroom.jpg',
      },
    ];

    for (let i = 0; i < sampleItems.length; i++) {
      const s = sampleItems[i];
      const catId = catByName.get(s.categoryName);
      if (!catId) continue;
      await db.insert(menuItems).values({
        categoryId: catId,
        name: s.name,
        description: s.description,
        price: s.price,
        isVeg: s.isVeg,
        isAvailable: true,
        isPopular: s.isPopular,
        isSpecialOffer: false,
        specialOfferLabel: '',
        isSampleUnverified: true,
        imageUrl: s.imageUrl,
        isRepresentativeImage: true,
        sortOrder: i + 1,
      });
    }
    console.log('[seed] Seeded 10 sample menu items (flagged for owner price verification)');
  }

  // 5. Seed initial Today's Special (demonstration/editable item)
  const [{ value: specialCount }] = await db.select({ value: count() }).from(todaysSpecials);
  if (Number(specialCount) === 0) {
    const today = new Date().toISOString().slice(0, 10);
    const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
    await db.insert(todaysSpecials).values({
      dishName: 'Chef Special Andhra Biryani & Chicken 65 Combo (Demo Special)',
      description:
        'Editable Today’s Special showcase. Replace with your daily dish, pricing, and photograph directly from the Admin Dashboard.',
      imageUrl: '/images/food/hero-biryani-feast.jpg',
      originalPrice: 450,
      specialPrice: 375,
      startDate: today,
      endDate: nextMonth,
      isAvailable: true,
      isActive: true,
    });
  }

  // 6. Seed clearly labeled representative Gallery placeholders (isOwnerPhoto: false)
  const [{ value: galleryCount }] = await db.select({ value: count() }).from(galleryImages);
  if (Number(galleryCount) === 0) {
    const initialGallery = [
      {
        title: 'Andhra Biryani Feast (Representative Dish Visual)',
        category: 'Biryani',
        caption: 'Representative culinary presentation — owner can upload real restaurant photos in Admin.',
        imageUrl: '/images/food/hero-biryani-feast.jpg',
        isOwnerPhoto: false,
        sortOrder: 1,
      },
      {
        title: 'Chicken 65 Starter (Representative Dish Photo)',
        category: 'Chicken Dishes',
        caption: 'Representative dish image — replace with kitchen photography in Admin Dashboard.',
        imageUrl: '/images/food/chicken-65.jpg',
        isOwnerPhoto: false,
        sortOrder: 2,
      },
      {
        title: 'Apollo Fish Seafood Starter (Representative Dish Photo)',
        category: 'Seafood',
        caption: 'Representative dish image — replace with kitchen photography in Admin Dashboard.',
        imageUrl: '/images/food/apollo-fish.jpg',
        isOwnerPhoto: false,
        sortOrder: 3,
      },
      {
        title: 'Paneer Butter Masala (Representative Dish Photo)',
        category: 'Vegetarian Dishes',
        caption: 'Representative dish image — replace with kitchen photography in Admin Dashboard.',
        imageUrl: '/images/food/paneer-butter-masala.jpg',
        isOwnerPhoto: false,
        sortOrder: 4,
      },
      {
        title: 'Chilli Paneer & Indo-Chinese Starters (Representative Dish Photo)',
        category: 'Starters',
        caption: 'Representative dish image — replace with kitchen photography in Admin Dashboard.',
        imageUrl: '/images/food/chilli-paneer.jpg',
        isOwnerPhoto: false,
        sortOrder: 5,
      },
    ];
    await db.insert(galleryImages).values(initialGallery);
  }

  // 7. Seed Festival Campaign Templates (Draft status, never marked Sent!)
  const [{ value: campaignCount }] = await db.select({ value: count() }).from(festivalCampaigns);
  if (Number(campaignCount) === 0) {
    const today = new Date().toISOString().slice(0, 10);
    await db.insert(festivalCampaigns).values(
      FESTIVALS.slice(0, 3).map((f) => ({
        festivalName: f.key,
        title: `${f.label} Family Celebration Offer`,
        greetingMessage: f.defaultGreeting,
        promoOffer: 'Special Festive Family Dining Menu — Visit us in Rajahmundry!',
        scheduledDate: today,
        status: 'Draft',
        targetAudienceCount: 0,
        deliveredCount: 0,
        deliveryMethod: 'click_to_whatsapp',
      })),
    );
  }

  // 8. Upgrade any legacy .svg illustration paths in existing DB records to real food photography
  const dishPhotoByName: Record<string, string> = {
    'Chicken 65': '/images/food/chicken-65.jpg',
    'Paneer Butter Masala': '/images/food/paneer-butter-masala.jpg',
    'Butter Chicken': '/images/food/butter-chicken.jpg',
    'Apollo Fish': '/images/food/apollo-fish.jpg',
    'Chilli Paneer': '/images/food/chilli-paneer.jpg',
    'Veg Manchurian': '/images/food/veg-manchurian.jpg',
    'Veg Corn Soup': '/images/food/veg-corn-soup.jpg',
    'Chilli Fish': '/images/food/chilli-fish.jpg',
    'Fish Manchurian': '/images/food/fish-manchurian.jpg',
    'Ginger Mushroom': '/images/food/ginger-mushroom.jpg',
  };

  for (const [dishName, photoUrl] of Object.entries(dishPhotoByName)) {
    await db
      .update(menuItems)
      .set({ imageUrl: photoUrl })
      .where(eq(menuItems.name, dishName));
  }

  await execRawSql(
    "UPDATE restaurant_settings SET hero_image_url = '/images/food/hero-biryani-feast.jpg' WHERE hero_image_url LIKE '%.svg'",
  );
  await execRawSql(
    "UPDATE todays_specials SET image_url = '/images/food/hero-biryani-feast.jpg' WHERE image_url LIKE '%.svg'",
  );
  await execRawSql(
    "UPDATE gallery_images SET image_url = '/images/food/hero-biryani-feast.jpg' WHERE image_url = '/images/hero-andhra-feast.svg'",
  );
  await execRawSql(
    "UPDATE gallery_images SET image_url = '/images/food/chicken-65.jpg' WHERE image_url = '/images/dish-chicken-65.svg'",
  );
  await execRawSql(
    "UPDATE gallery_images SET image_url = '/images/food/apollo-fish.jpg' WHERE image_url = '/images/dish-apollo-fish.svg'",
  );
  await execRawSql(
    "UPDATE gallery_images SET image_url = '/images/food/paneer-butter-masala.jpg' WHERE image_url = '/images/dish-paneer-butter-masala.svg'",
  );
  await execRawSql(
    "UPDATE gallery_images SET image_url = '/images/food/chilli-paneer.jpg' WHERE image_url = '/images/dish-chilli-paneer.svg'",
  );
}
