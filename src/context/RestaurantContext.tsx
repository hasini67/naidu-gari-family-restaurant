import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { DEFAULT_RESTAURANT_INFO } from '../../shared/constants';
import { apiRequest } from '../lib/api';
import type {
  GalleryImage,
  MenuCategory,
  MenuItem,
  PublicFeedbackItem,
  RestaurantSettings,
  TodaysSpecial,
} from '../types';

interface BootstrapData {
  settings: RestaurantSettings;
  categories: MenuCategory[];
  popularItems: MenuItem[];
  todaysSpecial: TodaysSpecial | null;
  gallery: GalleryImage[];
  approvedFeedback: PublicFeedbackItem[];
}

interface RestaurantContextValue {
  loading: boolean;
  settings: RestaurantSettings;
  categories: MenuCategory[];
  popularItems: MenuItem[];
  todaysSpecial: TodaysSpecial | null;
  gallery: GalleryImage[];
  approvedFeedback: PublicFeedbackItem[];
  refresh: () => Promise<void>;
}

const fallbackSettings: RestaurantSettings = {
  id: 1,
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
  publicSiteUrl: DEFAULT_RESTAURANT_INFO.publicSiteUrl,
  heroImageUrl: '/images/food/hero-biryani-feast.jpg',
  logoUrl: '',
  loyaltyMealsTarget: DEFAULT_RESTAURANT_INFO.loyaltyMealsTarget,
  birthdayDiscountPercent: DEFAULT_RESTAURANT_INFO.birthdayDiscountPercent,
  birthdayCouponValidityDays: DEFAULT_RESTAURANT_INFO.birthdayCouponValidityDays,
  socialInstagram: '',
  socialFacebook: '',
};

const RestaurantContext = createContext<RestaurantContextValue>({
  loading: true,
  settings: fallbackSettings,
  categories: [],
  popularItems: [],
  todaysSpecial: null,
  gallery: [],
  approvedFeedback: [],
  refresh: async () => {},
});

export function RestaurantProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<BootstrapData>({
    settings: fallbackSettings,
    categories: [],
    popularItems: [],
    todaysSpecial: null,
    gallery: [],
    approvedFeedback: [],
  });

  const refresh = useCallback(async () => {
    try {
      const res = await apiRequest<BootstrapData>('/api/public/bootstrap');
      setData({
        settings: res.settings || fallbackSettings,
        categories: res.categories || [],
        popularItems: res.popularItems || [],
        todaysSpecial: res.todaysSpecial || null,
        gallery: res.gallery || [],
        approvedFeedback: res.approvedFeedback || [],
      });
    } catch (err) {
      console.error('Failed to load restaurant bootstrap:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <RestaurantContext.Provider value={{ loading, ...data, refresh }}>
      {children}
    </RestaurantContext.Provider>
  );
}

export function useRestaurant() {
  return useContext(RestaurantContext);
}
