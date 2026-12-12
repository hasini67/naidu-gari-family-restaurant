export interface RestaurantSettings {
  id: number;
  name: string;
  tagline: string;
  heroDescription: string;
  aboutSummary: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  cuisines: string[];
  specialities: string[];
  approxPriceForTwo: number;
  googleRating: string;
  googleReviewCount: number;
  googleMapsUrl: string;
  googleReviewsUrl: string;
  openingDays: string;
  lunchHours: string;
  dinnerHours: string;
  publicSiteUrl: string;
  heroImageUrl: string;
  logoUrl: string;
  loyaltyMealsTarget: number;
  birthdayDiscountPercent: number;
  birthdayCouponValidityDays: number;
  socialInstagram: string;
  socialFacebook: string;
}

export interface MenuCategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
}

export interface MenuItem {
  id: number;
  categoryId: number;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  isAvailable: boolean;
  isPopular: boolean;
  isSpecialOffer: boolean;
  specialOfferLabel: string;
  isSampleUnverified: boolean;
  imageUrl: string;
  isRepresentativeImage: boolean;
  sortOrder: number;
}

export interface TodaysSpecial {
  id: number;
  dishName: string;
  description: string;
  imageUrl: string;
  originalPrice: number;
  specialPrice: number;
  startDate: string;
  endDate: string;
  isAvailable: boolean;
  isActive: boolean;
}

export interface GalleryImage {
  id: number;
  title: string;
  category: string;
  caption: string;
  imageUrl: string;
  isOwnerPhoto: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface PublicFeedbackItem {
  id: number;
  customerName: string;
  overallRating: number;
  comments: string;
  wouldRecommend: boolean;
  createdAt: string;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}
