import crypto from 'node:crypto';
import { Router } from 'express';
import { and, asc, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import QRCode from 'qrcode';
import { getDb, getDbMode } from '../db/index.js';
import {
  customerLeads,
  customers,
  feedback,
  galleryImages,
  loyaltyTransactions,
  menuCategories,
  menuItems,
  orderItems,
  orders,
  restaurantSettings,
  rewards,
  todaysSpecials,
} from '../db/schema.js';
import {
  buildWhatsAppUrl,
  feedbackCreateSchema,
  indianPhoneSchema,
  leadCreateSchema,
  normalizeIndianPhone,
  orderCreateSchema,
} from '../../shared/validation.js';
import {
  ensureBirthdayCouponIfEligible,
  getLoyaltyConfig,
  upsertCustomer,
} from '../services/loyaltyService.js';
import { z } from 'zod';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    dbMode: getDbMode(),
    timestamp: new Date().toISOString(),
  });
});

router.get('/public/bootstrap', async (_req, res) => {
  try {
    const db = getDb();
    const [settings] = await db.select().from(restaurantSettings).limit(1);
    const categories = await db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.isActive, true))
      .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.id));

    const popularItems = await db
      .select()
      .from(menuItems)
      .where(and(eq(menuItems.isPopular, true), eq(menuItems.isAvailable, true)))
      .orderBy(asc(menuItems.sortOrder), asc(menuItems.id))
      .limit(8);

    const today = new Date().toISOString().slice(0, 10);
    const specials = await db
      .select()
      .from(todaysSpecials)
      .where(and(eq(todaysSpecials.isActive, true), eq(todaysSpecials.isAvailable, true)))
      .orderBy(desc(todaysSpecials.updatedAt));

    const activeSpecial =
      specials.find((s) => s.startDate <= today && s.endDate >= today) || specials[0] || null;

    const gallery = await db
      .select()
      .from(galleryImages)
      .where(eq(galleryImages.isActive, true))
      .orderBy(asc(galleryImages.sortOrder), desc(galleryImages.createdAt))
      .limit(12);

    const approvedFeedback = await db
      .select({
        id: feedback.id,
        customerName: feedback.customerName,
        overallRating: feedback.overallRating,
        comments: feedback.comments,
        wouldRecommend: feedback.wouldRecommend,
        createdAt: feedback.createdAt,
      })
      .from(feedback)
      .where(eq(feedback.isPublicApproved, true))
      .orderBy(desc(feedback.createdAt))
      .limit(6);

    res.json({
      settings,
      categories,
      popularItems,
      todaysSpecial: activeSpecial,
      gallery,
      approvedFeedback,
    });
  } catch (err) {
    console.error('Bootstrap error:', err);
    res.status(500).json({ error: 'Failed to load restaurant data.' });
  }
});

router.get('/public/menu', async (req, res) => {
  try {
    const db = getDb();
    const categoryIdParam = req.query.categoryId ? Number(req.query.categoryId) : null;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const vegFilter = typeof req.query.veg === 'string' ? req.query.veg : 'all';
    const availableOnly = req.query.availableOnly !== 'false';

    const categories = await db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.isActive, true))
      .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.id));

    const conditions = [];
    if (categoryIdParam && !Number.isNaN(categoryIdParam)) {
      conditions.push(eq(menuItems.categoryId, categoryIdParam));
    }
    if (availableOnly) {
      conditions.push(eq(menuItems.isAvailable, true));
    }
    if (vegFilter === 'veg') {
      conditions.push(eq(menuItems.isVeg, true));
    } else if (vegFilter === 'nonveg') {
      conditions.push(eq(menuItems.isVeg, false));
    }
    if (search) {
      conditions.push(
        or(ilike(menuItems.name, `%${search}%`), ilike(menuItems.description, `%${search}%`)),
      );
    }

    const items = await db
      .select()
      .from(menuItems)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(asc(menuItems.categoryId), asc(menuItems.sortOrder), asc(menuItems.id));

    res.json({ categories, items });
  } catch (err) {
    console.error('Public menu error:', err);
    res.status(500).json({ error: 'Failed to load menu.' });
  }
});

router.get('/public/gallery', async (req, res) => {
  try {
    const db = getDb();
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';

    const conditions = [eq(galleryImages.isActive, true)];
    if (category && category !== 'All') {
      conditions.push(eq(galleryImages.category, category));
    }

    const items = await db
      .select()
      .from(galleryImages)
      .where(and(...conditions))
      .orderBy(asc(galleryImages.sortOrder), desc(galleryImages.createdAt));

    res.json({ items });
  } catch (err) {
    console.error('Public gallery error:', err);
    res.status(500).json({ error: 'Failed to load gallery.' });
  }
});

router.post('/public/leads', async (req, res) => {
  try {
    const parsed = leadCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid lead information.',
      });
      return;
    }

    const db = getDb();
    const normalizedPhone = normalizeIndianPhone(parsed.data.phone);

    const existing = await db
      .select()
      .from(customerLeads)
      .where(eq(customerLeads.phone, normalizedPhone))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({
        error: 'This mobile number is already registered in our Foodie Family!',
        alreadyRegistered: true,
      });
      return;
    }

    const consentTime = new Date();
    const [lead] = await db
      .insert(customerLeads)
      .values({
        name: parsed.data.name,
        phone: normalizedPhone,
        birthday: parsed.data.birthday || null,
        whatsappConsent: parsed.data.whatsappConsent,
        consentTimestamp: consentTime,
        source: parsed.data.source || 'popup',
      })
      .returning();

    // Also enroll in loyalty customer table
    const customer = await upsertCustomer({
      name: parsed.data.name,
      phone: normalizedPhone,
      birthday: parsed.data.birthday || null,
      whatsappConsent: parsed.data.whatsappConsent,
    });

    const birthdayCoupon = await ensureBirthdayCouponIfEligible(customer.id);

    res.status(201).json({
      message: 'Welcome to our Foodie Family! Your WhatsApp offers & wishes registration is confirmed.',
      lead,
      birthdayCoupon,
    });
  } catch (err) {
    console.error('Lead creation error:', err);
    res.status(500).json({ error: 'Failed to save registration. Please try again.' });
  }
});

router.post('/public/orders', async (req, res) => {
  try {
    const parsed = orderCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid order details.',
      });
      return;
    }

    const db = getDb();
    const itemIds = parsed.data.items.map((i) => i.menuItemId);
    const dbItems = await db
      .select()
      .from(menuItems)
      .where(inArray(menuItems.id, itemIds));

    const itemMap = new Map(dbItems.map((i) => [i.id, i]));
    const resolvedItems: Array<{
      menuItemId: number;
      itemName: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }> = [];

    let subtotal = 0;
    for (const reqItem of parsed.data.items) {
      const found = itemMap.get(reqItem.menuItemId);
      if (!found) {
        res.status(400).json({ error: `Menu item #${reqItem.menuItemId} was not found.` });
        return;
      }
      if (!found.isAvailable) {
        res.status(400).json({ error: `${found.name} is currently unavailable.` });
        return;
      }
      const lineTotal = found.price * reqItem.quantity;
      subtotal += lineTotal;
      resolvedItems.push({
        menuItemId: found.id,
        itemName: found.name,
        unitPrice: found.price,
        quantity: reqItem.quantity,
        lineTotal,
      });
    }

    const normalizedPhone = normalizeIndianPhone(parsed.data.phone);
    const customer = await upsertCustomer({
      name: parsed.data.customerName,
      phone: normalizedPhone,
    });

    const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const orderCode = `NG-${dateTag}-${crypto.randomInt(1000, 9999)}`;

    const [createdOrder] = await db
      .insert(orders)
      .values({
        orderCode,
        customerId: customer.id,
        customerName: parsed.data.customerName,
        phone: normalizedPhone,
        pickupDate: parsed.data.pickupDate,
        pickupTime: parsed.data.pickupTime,
        specialInstructions: parsed.data.specialInstructions || '',
        subtotal,
        paymentMethod: 'Cash on Pickup',
        status: 'Pending',
        loyaltyAwarded: false,
      })
      .returning();

    await db.insert(orderItems).values(
      resolvedItems.map((item) => ({
        orderId: createdOrder.id,
        ...item,
      })),
    );

    const [settings] = await db.select().from(restaurantSettings).limit(1);
    const waNumber = settings?.whatsappNumber || '919848978656';
    const itemLines = resolvedItems
      .map((i) => `- ${i.itemName} x ${i.quantity} (₹${i.lineTotal})`)
      .join('\n');
    const waMsg = `Hello Naidu Gari Family Restaurant! I placed a pickup pre-order (${orderCode}) and would like to enquire/confirm:\n\nName: ${createdOrder.customerName}\nMobile: +91 ${normalizedPhone}\nPickup: ${createdOrder.pickupDate} at ${createdOrder.pickupTime}\nItems:\n${itemLines}\nSubtotal: ₹${subtotal} (Cash on Pickup)${
      createdOrder.specialInstructions ? `\nNote: ${createdOrder.specialInstructions}` : ''
    }`;

    res.status(201).json({
      message: 'Pickup order submitted! Status is Pending Confirmation by the restaurant.',
      order: {
        ...createdOrder,
        items: resolvedItems,
      },
      whatsappUrl: buildWhatsAppUrl(waNumber, waMsg),
    });
  } catch (err) {
    console.error('Order creation error:', err);
    res.status(500).json({ error: 'Failed to place pickup order.' });
  }
});

router.get('/public/orders/:orderCode', async (req, res) => {
  try {
    const db = getDb();
    const orderCode = req.params.orderCode.trim().toUpperCase();
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderCode, orderCode))
      .limit(1);

    if (!order) {
      res.status(404).json({ error: 'Order not found. Please check your Order ID.' });
      return;
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id));

    res.json({
      order: {
        orderCode: order.orderCode,
        customerName: order.customerName,
        pickupDate: order.pickupDate,
        pickupTime: order.pickupTime,
        subtotal: order.subtotal,
        paymentMethod: order.paymentMethod,
        status: order.status,
        rejectionReason: order.rejectionReason,
        createdAt: order.createdAt,
        updatedAt: order.updatedAt,
        items,
      },
    });
  } catch (err) {
    console.error('Order lookup error:', err);
    res.status(500).json({ error: 'Failed to look up order.' });
  }
});

router.get('/public/loyalty/lookup', async (req, res) => {
  try {
    const phoneParam = typeof req.query.phone === 'string' ? req.query.phone : '';
    const parsedPhone = indianPhoneSchema.safeParse(phoneParam);
    if (!parsedPhone.success) {
      res.status(400).json({ error: parsedPhone.error.issues[0]?.message || 'Invalid phone number.' });
      return;
    }

    const db = getDb();
    const normalizedPhone = normalizeIndianPhone(parsedPhone.data);
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.phone, normalizedPhone))
      .limit(1);

    if (!customer) {
      res.status(404).json({
        error: 'No loyalty profile found for this mobile number yet. Register below to join!',
        notFound: true,
      });
      return;
    }

    await ensureBirthdayCouponIfEligible(customer.id);
    const config = await getLoyaltyConfig();

    const customerRewards = await db
      .select()
      .from(rewards)
      .where(eq(rewards.customerId, customer.id))
      .orderBy(desc(rewards.createdAt));

    const recentTx = await db
      .select()
      .from(loyaltyTransactions)
      .where(eq(loyaltyTransactions.customerId, customer.id))
      .orderBy(desc(loyaltyTransactions.createdAt))
      .limit(15);

    res.json({
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        birthday: customer.birthday,
        loyaltyCredits: customer.loyaltyCredits,
        totalMealsCompleted: customer.totalMealsCompleted,
        mealsTarget: config.mealsTarget,
        mealsRemainingForFree: Math.max(0, config.mealsTarget - customer.loyaltyCredits),
      },
      rewards: customerRewards,
      transactions: recentTx,
    });
  } catch (err) {
    console.error('Loyalty lookup error:', err);
    res.status(500).json({ error: 'Failed to look up loyalty account.' });
  }
});

router.post('/public/loyalty/register', async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2, 'Please enter your name').max(100),
      phone: indianPhoneSchema,
      birthday: z
        .string()
        .trim()
        .optional()
        .nullable()
        .refine((v) => !v || /^\d{4}-\d{2}-\d{2}$/.test(v), 'Invalid birthday format'),
      whatsappConsent: z.boolean().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input.' });
      return;
    }

    const customer = await upsertCustomer({
      name: parsed.data.name,
      phone: parsed.data.phone,
      birthday: parsed.data.birthday || null,
      whatsappConsent: Boolean(parsed.data.whatsappConsent),
    });

    await ensureBirthdayCouponIfEligible(customer.id);
    const config = await getLoyaltyConfig();

    const db = getDb();
    const customerRewards = await db
      .select()
      .from(rewards)
      .where(eq(rewards.customerId, customer.id))
      .orderBy(desc(rewards.createdAt));

    res.status(201).json({
      message: 'Loyalty profile ready! Earn 1 credit per verified completed meal.',
      customer: {
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        birthday: customer.birthday,
        loyaltyCredits: customer.loyaltyCredits,
        totalMealsCompleted: customer.totalMealsCompleted,
        mealsTarget: config.mealsTarget,
        mealsRemainingForFree: Math.max(0, config.mealsTarget - customer.loyaltyCredits),
      },
      rewards: customerRewards,
      transactions: [],
    });
  } catch (err) {
    console.error('Loyalty register error:', err);
    res.status(500).json({ error: 'Failed to register loyalty profile.' });
  }
});

router.post('/public/feedback', async (req, res) => {
  try {
    const parsed = feedbackCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid feedback submission.',
      });
      return;
    }

    const db = getDb();
    const normalizedPhone = parsed.data.phone ? normalizeIndianPhone(parsed.data.phone) : '';

    const [created] = await db
      .insert(feedback)
      .values({
        customerName: parsed.data.customerName?.trim() || 'Anonymous Guest',
        phone: normalizedPhone,
        foodRating: parsed.data.foodRating,
        serviceRating: parsed.data.serviceRating,
        cleanlinessRating: parsed.data.cleanlinessRating,
        overallRating: parsed.data.overallRating,
        comments: parsed.data.comments,
        wouldRecommend: parsed.data.wouldRecommend,
        isResolved: false,
        isPublicApproved: false, // Never publish private feedback without admin/owner approval
      })
      .returning();

    res.status(201).json({
      message: 'Thank you for your valuable feedback! Our management team will review it shortly.',
      feedbackId: created.id,
    });
  } catch (err) {
    console.error('Feedback submit error:', err);
    res.status(500).json({ error: 'Failed to submit feedback.' });
  }
});

router.get('/public/qr', async (req, res) => {
  try {
    const db = getDb();
    const [settings] = await db.select().from(restaurantSettings).limit(1);
    const baseUrl = (
      (typeof req.query.url === 'string' && req.query.url.trim()) ||
      settings?.publicSiteUrl ||
      process.env.PUBLIC_SITE_URL ||
      'https://naidugarirestaurant.in'
    ).replace(/\/+$/, '');

    const menuUrl = `${baseUrl}/menu`;
    const pngDataUrl = await QRCode.toDataURL(menuUrl, {
      width: 600,
      margin: 2,
      color: {
        dark: '#33251D',
        light: '#FFF8ED',
      },
    });
    const svgString = await QRCode.toString(menuUrl, {
      type: 'svg',
      margin: 2,
      color: {
        dark: '#33251D',
        light: '#FFF8ED',
      },
    });

    res.json({
      menuUrl,
      pngDataUrl,
      svgString,
    });
  } catch (err) {
    console.error('QR generation error:', err);
    res.status(500).json({ error: 'Failed to generate QR code.' });
  }
});

export default router;
