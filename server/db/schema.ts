import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const adminUsers = pgTable('admin_users', {
  id: serial('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  role: text('role').notNull().default('owner'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const restaurantSettings = pgTable('restaurant_settings', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  tagline: text('tagline').notNull(),
  heroDescription: text('hero_description').notNull(),
  aboutSummary: text('about_summary').notNull(),
  address: text('address').notNull(),
  phone: text('phone').notNull(),
  whatsappNumber: text('whatsapp_number').notNull(),
  cuisines: jsonb('cuisines').$type<string[]>().notNull(),
  specialities: jsonb('specialities').$type<string[]>().notNull(),
  approxPriceForTwo: integer('approx_price_for_two').notNull().default(350),
  googleRating: text('google_rating').notNull().default('4.4'),
  googleReviewCount: integer('google_review_count').notNull().default(1738),
  googleMapsUrl: text('google_maps_url').notNull(),
  googleReviewsUrl: text('google_reviews_url').notNull(),
  openingDays: text('opening_days').notNull().default('Monday to Sunday'),
  lunchHours: text('lunch_hours').notNull().default('11:30 AM – 3:30 PM'),
  dinnerHours: text('dinner_hours').notNull().default('6:30 PM – 11:00 PM'),
  publicSiteUrl: text('public_site_url').notNull().default('https://naidugarirestaurant.in'),
  heroImageUrl: text('hero_image_url').notNull().default('/images/food/hero-biryani-feast.jpg'),
  logoUrl: text('logo_url').notNull().default(''),
  loyaltyMealsTarget: integer('loyalty_meals_target').notNull().default(10),
  birthdayDiscountPercent: integer('birthday_discount_percent').notNull().default(15),
  birthdayCouponValidityDays: integer('birthday_coupon_validity_days').notNull().default(14),
  socialInstagram: text('social_instagram').notNull().default(''),
  socialFacebook: text('social_facebook').notNull().default(''),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const menuCategories = pgTable(
  'menu_categories',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull().unique(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    sortIdx: index('menu_categories_sort_idx').on(table.sortOrder),
  }),
);

export const menuItems = pgTable(
  'menu_items',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .notNull()
      .references(() => menuCategories.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    price: integer('price').notNull(),
    isVeg: boolean('is_veg').notNull().default(true),
    isAvailable: boolean('is_available').notNull().default(true),
    isPopular: boolean('is_popular').notNull().default(false),
    isSpecialOffer: boolean('is_special_offer').notNull().default(false),
    specialOfferLabel: text('special_offer_label').notNull().default(''),
    isSampleUnverified: boolean('is_sample_unverified').notNull().default(false),
    imageUrl: text('image_url').notNull().default(''),
    isRepresentativeImage: boolean('is_representative_image').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    catIdx: index('menu_items_category_idx').on(table.categoryId),
    availIdx: index('menu_items_available_idx').on(table.isAvailable),
    vegIdx: index('menu_items_veg_idx').on(table.isVeg),
  }),
);

export const galleryImages = pgTable(
  'gallery_images',
  {
    id: serial('id').primaryKey(),
    title: text('title').notNull(),
    category: text('category').notNull(),
    caption: text('caption').notNull().default(''),
    imageUrl: text('image_url').notNull(),
    isOwnerPhoto: boolean('is_owner_photo').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    catIdx: index('gallery_category_idx').on(table.category),
  }),
);

export const todaysSpecials = pgTable(
  'todays_specials',
  {
    id: serial('id').primaryKey(),
    dishName: text('dish_name').notNull(),
    description: text('description').notNull(),
    imageUrl: text('image_url').notNull().default(''),
    originalPrice: integer('original_price').notNull(),
    specialPrice: integer('special_price').notNull(),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    isAvailable: boolean('is_available').notNull().default(true),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    activeIdx: index('todays_specials_active_idx').on(table.isActive, table.isAvailable),
  }),
);

export const customerLeads = pgTable(
  'customer_leads',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    birthday: text('birthday'),
    whatsappConsent: boolean('whatsapp_consent').notNull().default(false),
    consentTimestamp: timestamp('consent_timestamp').notNull(),
    source: text('source').notNull().default('popup'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    phoneUniq: uniqueIndex('customer_leads_phone_uniq').on(table.phone),
    consentIdx: index('customer_leads_consent_idx').on(table.whatsappConsent),
  }),
);

export const customers = pgTable(
  'customers',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    birthday: text('birthday'),
    whatsappConsent: boolean('whatsapp_consent').notNull().default(false),
    consentTimestamp: timestamp('consent_timestamp'),
    loyaltyCredits: integer('loyalty_credits').notNull().default(0),
    totalMealsCompleted: integer('total_meals_completed').notNull().default(0),
    totalOrders: integer('total_orders').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    phoneUniq: uniqueIndex('customers_phone_uniq').on(table.phone),
  }),
);

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderCode: text('order_code').notNull().unique(),
    customerId: integer('customer_id').references(() => customers.id, { onDelete: 'set null' }),
    customerName: text('customer_name').notNull(),
    phone: text('phone').notNull(),
    pickupDate: text('pickup_date').notNull(),
    pickupTime: text('pickup_time').notNull(),
    specialInstructions: text('special_instructions').notNull().default(''),
    subtotal: integer('subtotal').notNull(),
    paymentMethod: text('payment_method').notNull().default('Cash on Pickup'),
    status: text('status').notNull().default('Pending'),
    loyaltyAwarded: boolean('loyalty_awarded').notNull().default(false),
    rejectionReason: text('rejection_reason').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    phoneIdx: index('orders_phone_idx').on(table.phone),
    statusIdx: index('orders_status_idx').on(table.status),
    createdIdx: index('orders_created_idx').on(table.createdAt),
  }),
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    menuItemId: integer('menu_item_id').references(() => menuItems.id, { onDelete: 'set null' }),
    itemName: text('item_name').notNull(),
    unitPrice: integer('unit_price').notNull(),
    quantity: integer('quantity').notNull(),
    lineTotal: integer('line_total').notNull(),
  },
  (table) => ({
    orderIdx: index('order_items_order_idx').on(table.orderId),
  }),
);

export const loyaltyTransactions = pgTable(
  'loyalty_transactions',
  {
    id: serial('id').primaryKey(),
    customerId: integer('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    orderId: integer('order_id').references(() => orders.id, { onDelete: 'set null' }),
    type: text('type').notNull(), // 'earned' | 'redeemed' | 'adjustment'
    creditsDelta: integer('credits_delta').notNull(),
    note: text('note').notNull().default(''),
    staffName: text('staff_name').notNull().default('System'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    customerIdx: index('loyalty_tx_customer_idx').on(table.customerId),
  }),
);

export const rewards = pgTable(
  'rewards',
  {
    id: serial('id').primaryKey(),
    customerId: integer('customer_id')
      .notNull()
      .references(() => customers.id, { onDelete: 'cascade' }),
    rewardType: text('reward_type').notNull(), // 'free_meal' | 'birthday_discount'
    title: text('title').notNull(),
    couponCode: text('coupon_code').notNull().unique(),
    discountPercent: integer('discount_percent'),
    status: text('status').notNull().default('available'), // 'available' | 'redeemed' | 'expired'
    validFrom: text('valid_from').notNull(),
    validUntil: text('valid_until').notNull(),
    redeemedAt: timestamp('redeemed_at'),
    redeemedByStaff: text('redeemed_by_staff'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    customerIdx: index('rewards_customer_idx').on(table.customerId),
    statusIdx: index('rewards_status_idx').on(table.status),
  }),
);

export const festivalCampaigns = pgTable(
  'festival_campaigns',
  {
    id: serial('id').primaryKey(),
    festivalName: text('festival_name').notNull(),
    title: text('title').notNull(),
    greetingMessage: text('greeting_message').notNull(),
    promoOffer: text('promo_offer').notNull().default(''),
    scheduledDate: text('scheduled_date').notNull(),
    status: text('status').notNull().default('Draft'),
    targetAudienceCount: integer('target_audience_count').notNull().default(0),
    deliveredCount: integer('delivered_count').notNull().default(0),
    deliveryMethod: text('delivery_method').notNull().default('click_to_whatsapp'),
    lastAttemptNote: text('last_attempt_note').notNull().default(''),
    sentAt: timestamp('sent_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => ({
    festivalIdx: index('festival_campaigns_festival_idx').on(table.festivalName),
  }),
);

export const feedback = pgTable(
  'feedback',
  {
    id: serial('id').primaryKey(),
    customerName: text('customer_name').notNull().default('Anonymous Guest'),
    phone: text('phone').notNull().default(''),
    foodRating: integer('food_rating').notNull(),
    serviceRating: integer('service_rating').notNull(),
    cleanlinessRating: integer('cleanliness_rating').notNull(),
    overallRating: integer('overall_rating').notNull(),
    comments: text('comments').notNull(),
    wouldRecommend: boolean('would_recommend').notNull().default(true),
    isResolved: boolean('is_resolved').notNull().default(false),
    adminResponse: text('admin_response').notNull().default(''),
    respondedAt: timestamp('responded_at'),
    isPublicApproved: boolean('is_public_approved').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => ({
    ratingIdx: index('feedback_rating_idx').on(table.overallRating),
    createdIdx: index('feedback_created_idx').on(table.createdAt),
  }),
);
