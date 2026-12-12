export const DEFAULT_RESTAURANT_INFO = {
  name: 'Naidu Gari Family Restaurant',
  tagline: 'Authentic Flavours. Delicious Moments. A Place for Everyone.',
  heroDescription:
    'Enjoy delicious Andhra cuisine, flavourful biryanis, fresh starters and a variety of Indian and Chinese dishes at Naidu Gari Family Restaurant, Rajahmundry.',
  aboutSummary:
    'Welcome to Naidu Gari Family Restaurant in Rajahmundry. Known for authentic Andhra flavours, aromatic biryanis, freshly prepared starters, seafood delicacies, and classic Indian and Chinese dishes, we offer a warm family dining experience designed for everyone.',
  address:
    '54-10-4, Ave Appa Rao Road, beside Bible Place Church, Thota Ramulu Nagar, Prakasam Nagar, Rajamahendravaram, Andhra Pradesh – 533103',
  phone: '+91 98489 78656',
  whatsappNumber: '919848978656',
  cuisines: [
    'Andhra Cuisine',
    'South Indian',
    'North Indian',
    'Chinese',
    'Biryani',
    'Seafood',
  ],
  specialities: [
    'Chicken Biryani',
    'Veg Biryani',
    'Chicken Starters',
    'Seafood',
    'Indian Curries',
    'Chinese Starters',
  ],
  approxPriceForTwo: 350,
  googleRating: '4.4',
  googleReviewCount: 1738,
  googleMapsQuery:
    'Naidu Gari Family Restaurant, 54-10-4, Ave Appa Rao Road, beside Bible Place Church, Thota Ramulu Nagar, Prakasam Nagar, Rajamahendravaram, Andhra Pradesh 533103',
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Naidu+Gari+Family+Restaurant+Ave+Appa+Rao+Road+Prakasam+Nagar+Rajamahendravaram+Andhra+Pradesh+533103',
  googleReviewsUrl:
    'https://www.google.com/maps/search/?api=1&query=Naidu+Gari+Family+Restaurant+Rajamahendravaram+reviews',
  openingHours: {
    days: 'Monday to Sunday',
    lunch: '11:30 AM – 3:30 PM',
    dinner: '6:30 PM – 11:00 PM',
  },
  publicSiteUrl: 'https://naidugarirestaurant.in',
  loyaltyMealsTarget: 10,
  birthdayDiscountPercent: 15,
  birthdayCouponValidityDays: 14,
  listedMenuCountNote: '~182 dishes listed in full restaurant menu (editable in Admin)',
};

export const MENU_CATEGORY_NAMES = [
  'Soups',
  'Veg Starters',
  'Non-Veg Starters',
  'Seafood Starters',
  'Veg Main Course',
  'Non-Veg Main Course',
  'Indian Breads',
  'Rice',
  'Veg Biryani',
  'Non-Veg Biryani',
  'Veg Fried Rice',
  'Non-Veg Fried Rice',
  'Veg Noodles',
  'Non-Veg Noodles',
  'Snacks',
  'Accompaniments',
  'Festival Specials',
  'Special Dishes',
] as const;

export const CATEGORY_PHOTO_MAP: Record<string, string> = {
  Soups: '/images/food/veg-corn-soup.jpg',
  'Veg Starters': '/images/food/chilli-paneer.jpg',
  'Non-Veg Starters': '/images/food/chicken-65.jpg',
  'Seafood Starters': '/images/food/apollo-fish.jpg',
  'Veg Main Course': '/images/food/paneer-butter-masala.jpg',
  'Non-Veg Main Course': '/images/food/butter-chicken.jpg',
  'Indian Breads': '/images/food/indian-breads.jpg',
  Rice: '/images/food/rice.jpg',
  'Veg Biryani': '/images/food/veg-biryani.jpg',
  'Non-Veg Biryani': '/images/food/hero-biryani-feast.jpg',
  'Veg Fried Rice': '/images/food/veg-fried-rice.jpg',
  'Non-Veg Fried Rice': '/images/food/nonveg-fried-rice.jpg',
  'Veg Noodles': '/images/food/veg-noodles.jpg',
  'Non-Veg Noodles': '/images/food/nonveg-noodles.jpg',
  Snacks: '/images/food/snacks.jpg',
  Accompaniments: '/images/food/accompaniments.jpg',
  'Festival Specials': '/images/food/festival-specials.jpg',
  'Special Dishes': '/images/food/special-dishes.jpg',
};

export const ORDER_STATUSES = [
  'Pending',
  'Accepted',
  'Preparing',
  'Ready for Pickup',
  'Completed',
  'Rejected',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const FESTIVALS = [
  {
    key: 'Sankranti',
    label: 'Sankranti',
    defaultGreeting:
      'Happy Sankranti from Naidu Gari Family Restaurant! Celebrate this festive season with your loved ones and enjoy delicious food. Visit us for our special festive offers!',
  },
  {
    key: 'Ugadi',
    label: 'Ugadi',
    defaultGreeting:
      'Happy Ugadi from Naidu Gari Family Restaurant! Wishing you a joyful Telugu New Year filled with prosperity and authentic Andhra flavours. Join us for a memorable family feast!',
  },
  {
    key: 'Diwali',
    label: 'Diwali',
    defaultGreeting:
      'Happy Diwali from Naidu Gari Family Restaurant! May the Festival of Lights brighten your home. Celebrate with our flavourful biryanis and festive specials!',
  },
  {
    key: 'Dussehra',
    label: 'Dussehra',
    defaultGreeting:
      'Happy Dussehra from Naidu Gari Family Restaurant! Gather with family and friends to celebrate with authentic starters, biryanis, and festive treats.',
  },
  {
    key: 'Christmas',
    label: 'Christmas',
    defaultGreeting:
      'Merry Christmas from Naidu Gari Family Restaurant! Wishing you warmth, happiness, and delicious moments with your family this holiday season.',
  },
  {
    key: 'New Year',
    label: 'New Year',
    defaultGreeting:
      'Happy New Year from Naidu Gari Family Restaurant! Welcome the new year with great company and authentic Andhra, Indian, and Chinese favourites in Rajahmundry.',
  },
  {
    key: 'Eid',
    label: 'Eid',
    defaultGreeting:
      'Eid Mubarak from Naidu Gari Family Restaurant! Celebrate this joyous occasion with our signature biryanis, aromatic curries, and warm hospitality.',
  },
] as const;

export const GALLERY_CATEGORIES = [
  'Biryani',
  'Chicken Dishes',
  'Seafood',
  'Vegetarian Dishes',
  'Starters',
  'Restaurant Interior',
  'Restaurant Exterior',
  'Family Dining',
] as const;
