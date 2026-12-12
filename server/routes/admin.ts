import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { and, asc, count, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { CATEGORY_PHOTO_MAP, ORDER_STATUSES } from '../../shared/constants.js';
import { normalizeIndianPhone } from '../../shared/validation.js';
import { getDb } from '../db/index.js';
import {
  adminUsers,
  customerLeads,
  customers,
  feedback,
  festivalCampaigns,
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
import { requireAdminAuth, signAdminToken } from '../middleware/auth.js';
import { imageUpload } from '../middleware/upload.js';
import {
  awardLoyaltyCredit,
  ensureBirthdayCouponIfEligible,
  redeemRewardById,
} from '../services/loyaltyService.js';
import {
  generateClickToWhatsAppLinks,
  isWhatsAppCloudConfigured,
  sendWhatsAppCloudMessage,
} from '../services/whatsappService.js';

const router = Router();

// --- AUTH ---
router.post('/login', async (req, res) => {
  try {
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid email and password are required.' });
      return;
    }

    const db = getDb();
    const [admin] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.email, parsed.data.email.trim().toLowerCase()))
      .limit(1);

    if (!admin) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const valid = await bcrypt.compare(parsed.data.password, admin.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const payload = {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    };
    const token = signAdminToken(payload);

    res.cookie('ng_admin_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({ admin: payload, token });
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/logout', (_req, res) => {
  res.clearCookie('ng_admin_token');
  res.json({ ok: true });
});

router.use(requireAdminAuth);

router.get('/me', (req, res) => {
  res.json({ admin: req.admin });
});

router.post('/change-password', async (req, res) => {
  try {
    const schema = z.object({
      currentPassword: z.string().min(1),
      newPassword: z.string().min(8, 'New password must be at least 8 characters'),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password data.' });
      return;
    }

    const db = getDb();
    const [admin] = await db
      .select()
      .from(adminUsers)
      .where(eq(adminUsers.id, req.admin!.id))
      .limit(1);

    if (!admin) {
      res.status(404).json({ error: 'Admin account not found.' });
      return;
    }

    const ok = await bcrypt.compare(parsed.data.currentPassword, admin.passwordHash);
    if (!ok) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
    await db
      .update(adminUsers)
      .set({ passwordHash: newHash, updatedAt: new Date() })
      .where(eq(adminUsers.id, admin.id));

    res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Password change error:', err);
    res.status(500).json({ error: 'Failed to change password.' });
  }
});

// --- IMAGE UPLOAD ---
router.post('/upload', imageUpload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'No image file uploaded.' });
    return;
  }
  res.status(201).json({
    imageUrl: `/uploads/${req.file.filename}`,
    filename: req.file.filename,
  });
});

// --- OVERVIEW ANALYTICS ---
router.get('/overview', async (_req, res) => {
  try {
    const db = getDb();

    const [{ value: totalCustomers }] = await db.select({ value: count() }).from(customers);
    const [{ value: totalLeads }] = await db.select({ value: count() }).from(customerLeads);
    const [{ value: optedInLeads }] = await db
      .select({ value: count() })
      .from(customerLeads)
      .where(eq(customerLeads.whatsappConsent, true));
    const [{ value: totalOrders }] = await db.select({ value: count() }).from(orders);
    const [{ value: pendingOrders }] = await db
      .select({ value: count() })
      .from(orders)
      .where(eq(orders.status, 'Pending'));
    const [{ value: completedOrders }] = await db
      .select({ value: count() })
      .from(orders)
      .where(eq(orders.status, 'Completed'));

    const [{ totalCredits }] = await db
      .select({ totalCredits: sql<number>`COALESCE(SUM(${customers.loyaltyCredits}), 0)` })
      .from(customers);

    const [{ value: rewardsRedeemed }] = await db
      .select({ value: count() })
      .from(rewards)
      .where(eq(rewards.status, 'redeemed'));

    const [{ avgRating, totalFeedback }] = await db
      .select({
        avgRating: sql<string>`COALESCE(ROUND(AVG(${feedback.overallRating})::numeric, 2), 0)`,
        totalFeedback: count(),
      })
      .from(feedback);

    const [{ value: totalMenuItems }] = await db.select({ value: count() }).from(menuItems);

    const allOrders = await db
      .select({
        status: orders.status,
        subtotal: orders.subtotal,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(200);

    const statusCounts: Record<string, number> = {};
    for (const st of ORDER_STATUSES) statusCounts[st] = 0;
    const dailyMap = new Map<string, { date: string; orders: number; revenue: number }>();

    for (const ord of allOrders) {
      statusCounts[ord.status] = (statusCounts[ord.status] || 0) + 1;
      const dayKey = new Date(ord.createdAt).toISOString().slice(0, 10);
      const cur = dailyMap.get(dayKey) || { date: dayKey, orders: 0, revenue: 0 };
      cur.orders += 1;
      if (ord.status !== 'Rejected' && ord.status !== 'Cancelled') {
        cur.revenue += ord.subtotal;
      }
      dailyMap.set(dayKey, cur);
    }

    const orderStatusChart = Object.entries(statusCounts).map(([name, value]) => ({
      name,
      value,
    }));

    const dailyOrdersChart = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    res.json({
      stats: {
        totalCustomers: Number(totalCustomers),
        totalLeads: Number(totalLeads),
        optedInLeads: Number(optedInLeads),
        totalOrders: Number(totalOrders),
        pendingOrders: Number(pendingOrders),
        completedOrders: Number(completedOrders),
        totalLoyaltyCredits: Number(totalCredits),
        rewardsRedeemed: Number(rewardsRedeemed),
        avgFeedbackRating: Number(avgRating),
        totalFeedback: Number(totalFeedback),
        totalMenuItems: Number(totalMenuItems),
      },
      charts: {
        orderStatusChart,
        dailyOrdersChart,
      },
      whatsappCloudConfigured: isWhatsAppCloudConfigured(),
    });
  } catch (err) {
    console.error('Overview error:', err);
    res.status(500).json({ error: 'Failed to load dashboard overview.' });
  }
});

// --- MENU MANAGEMENT ---
router.get('/menu', async (_req, res) => {
  try {
    const db = getDb();
    const categories = await db
      .select()
      .from(menuCategories)
      .orderBy(asc(menuCategories.sortOrder), asc(menuCategories.id));
    const items = await db
      .select()
      .from(menuItems)
      .orderBy(asc(menuItems.categoryId), asc(menuItems.sortOrder), asc(menuItems.id));
    res.json({ categories, items });
  } catch (err) {
    console.error('Admin menu get error:', err);
    res.status(500).json({ error: 'Failed to load menu.' });
  }
});

router.post('/menu/categories', async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(80),
      description: z.string().trim().max(300).optional(),
      sortOrder: z.number().int().optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid category.' });
      return;
    }

    const db = getDb();
    const slug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const [created] = await db
      .insert(menuCategories)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description || '',
        sortOrder: parsed.data.sortOrder ?? 99,
        isActive: parsed.data.isActive ?? true,
      })
      .returning();

    res.status(201).json({ category: created });
  } catch (err) {
    console.error('Create category error:', err);
    res.status(400).json({ error: 'Category name already exists or is invalid.' });
  }
});

router.post('/menu/items', async (req, res) => {
  try {
    const schema = z.object({
      categoryId: z.number().int().positive(),
      name: z.string().trim().min(2).max(120),
      description: z.string().trim().max(500).optional(),
      price: z.number().int().min(1).max(100000),
      isVeg: z.boolean(),
      isAvailable: z.boolean().optional(),
      isPopular: z.boolean().optional(),
      isSpecialOffer: z.boolean().optional(),
      specialOfferLabel: z.string().trim().max(60).optional(),
      isSampleUnverified: z.boolean().optional(),
      imageUrl: z.string().trim().max(500).optional(),
      isRepresentativeImage: z.boolean().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid menu item.' });
      return;
    }

    const db = getDb();
    const [catRow] = await db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.id, parsed.data.categoryId))
      .limit(1);
    const defaultCategoryPhoto = catRow ? CATEGORY_PHOTO_MAP[catRow.name] || '' : '';
    const resolvedImageUrl = parsed.data.imageUrl || defaultCategoryPhoto;

    const [created] = await db
      .insert(menuItems)
      .values({
        categoryId: parsed.data.categoryId,
        name: parsed.data.name,
        description: parsed.data.description || '',
        price: parsed.data.price,
        isVeg: parsed.data.isVeg,
        isAvailable: parsed.data.isAvailable ?? true,
        isPopular: parsed.data.isPopular ?? false,
        isSpecialOffer: parsed.data.isSpecialOffer ?? false,
        specialOfferLabel: parsed.data.specialOfferLabel || '',
        isSampleUnverified: parsed.data.isSampleUnverified ?? false,
        imageUrl: resolvedImageUrl,
        isRepresentativeImage: parsed.data.isRepresentativeImage ?? !parsed.data.imageUrl,
      })
      .returning();

    res.status(201).json({ item: created });
  } catch (err) {
    console.error('Create menu item error:', err);
    res.status(500).json({ error: 'Failed to create menu item.' });
  }
});

router.post('/menu/items/bulk', async (req, res) => {
  try {
    const schema = z.object({
      items: z
        .array(
          z.object({
            categoryName: z.string().trim().min(1),
            name: z.string().trim().min(2),
            description: z.string().trim().optional(),
            price: z.number().int().min(1),
            isVeg: z.boolean(),
            isAvailable: z.boolean().optional(),
            isPopular: z.boolean().optional(),
          }),
        )
        .min(1)
        .max(250),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid bulk payload.' });
      return;
    }

    const db = getDb();
    const cats = await db.select().from(menuCategories);
    const catMap = new Map(cats.map((c) => [c.name.toLowerCase(), c]));

    let insertedCount = 0;
    const skipped: string[] = [];

    for (const item of parsed.data.items) {
      const cat = catMap.get(item.categoryName.toLowerCase());
      if (!cat) {
        skipped.push(`${item.name} (unknown category: ${item.categoryName})`);
        continue;
      }
      await db.insert(menuItems).values({
        categoryId: cat.id,
        name: item.name,
        description: item.description || '',
        price: item.price,
        isVeg: item.isVeg,
        isAvailable: item.isAvailable ?? true,
        isPopular: item.isPopular ?? false,
        isSampleUnverified: false,
        imageUrl: CATEGORY_PHOTO_MAP[cat.name] || '/images/food/hero-biryani-feast.jpg',
        isRepresentativeImage: true,
      });
      insertedCount++;
    }

    res.status(201).json({ insertedCount, skipped });
  } catch (err) {
    console.error('Bulk import error:', err);
    res.status(500).json({ error: 'Failed to import menu items.' });
  }
});

router.put('/menu/items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      categoryId: z.number().int().positive().optional(),
      name: z.string().trim().min(2).max(120).optional(),
      description: z.string().trim().max(500).optional(),
      price: z.number().int().min(1).max(100000).optional(),
      isVeg: z.boolean().optional(),
      isAvailable: z.boolean().optional(),
      isPopular: z.boolean().optional(),
      isSpecialOffer: z.boolean().optional(),
      specialOfferLabel: z.string().trim().max(60).optional(),
      isSampleUnverified: z.boolean().optional(),
      imageUrl: z.string().trim().max(500).optional(),
      isRepresentativeImage: z.boolean().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
      return;
    }

    const db = getDb();
    const [updated] = await db
      .update(menuItems)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(menuItems.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    res.json({ item: updated });
  } catch (err) {
    console.error('Update menu item error:', err);
    res.status(500).json({ error: 'Failed to update menu item.' });
  }
});

router.delete('/menu/items/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const deleted = await db.delete(menuItems).where(eq(menuItems.id, id)).returning();
    if (deleted.length === 0) {
      res.status(404).json({ error: 'Menu item not found.' });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete menu item error:', err);
    res.status(500).json({ error: 'Failed to delete menu item.' });
  }
});

// --- TODAY'S SPECIAL ---
router.get('/specials', async (_req, res) => {
  try {
    const db = getDb();
    const specials = await db
      .select()
      .from(todaysSpecials)
      .orderBy(desc(todaysSpecials.updatedAt));
    res.json({ specials });
  } catch (err) {
    console.error('Get specials error:', err);
    res.status(500).json({ error: 'Failed to load specials.' });
  }
});

router.post('/specials', async (req, res) => {
  try {
    const schema = z.object({
      dishName: z.string().trim().min(2).max(140),
      description: z.string().trim().min(5).max(500),
      imageUrl: z.string().trim().max(500).optional(),
      originalPrice: z.number().int().min(1),
      specialPrice: z.number().int().min(1),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      isAvailable: z.boolean().optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid special data.' });
      return;
    }

    const db = getDb();
    if (parsed.data.isActive) {
      await db.update(todaysSpecials).set({ isActive: false });
    }
    const [created] = await db
      .insert(todaysSpecials)
      .values({
        dishName: parsed.data.dishName,
        description: parsed.data.description,
        imageUrl: parsed.data.imageUrl || '/images/food/hero-biryani-feast.jpg',
        originalPrice: parsed.data.originalPrice,
        specialPrice: parsed.data.specialPrice,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        isAvailable: parsed.data.isAvailable ?? true,
        isActive: parsed.data.isActive ?? true,
      })
      .returning();

    res.status(201).json({ special: created });
  } catch (err) {
    console.error('Create special error:', err);
    res.status(500).json({ error: 'Failed to create special.' });
  }
});

router.put('/specials/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      dishName: z.string().trim().min(2).max(140).optional(),
      description: z.string().trim().min(5).max(500).optional(),
      imageUrl: z.string().trim().max(500).optional(),
      originalPrice: z.number().int().min(1).optional(),
      specialPrice: z.number().int().min(1).optional(),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
      isAvailable: z.boolean().optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
      return;
    }

    const db = getDb();
    if (parsed.data.isActive === true) {
      await db.update(todaysSpecials).set({ isActive: false });
    }
    const [updated] = await db
      .update(todaysSpecials)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(todaysSpecials.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Special not found.' });
      return;
    }
    res.json({ special: updated });
  } catch (err) {
    console.error('Update special error:', err);
    res.status(500).json({ error: 'Failed to update special.' });
  }
});

router.delete('/specials/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    await db.delete(todaysSpecials).where(eq(todaysSpecials.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete special error:', err);
    res.status(500).json({ error: 'Failed to delete special.' });
  }
});

// --- GALLERY MANAGEMENT ---
router.get('/gallery', async (_req, res) => {
  try {
    const db = getDb();
    const items = await db
      .select()
      .from(galleryImages)
      .orderBy(asc(galleryImages.sortOrder), desc(galleryImages.createdAt));
    res.json({ items });
  } catch (err) {
    console.error('Admin gallery error:', err);
    res.status(500).json({ error: 'Failed to load gallery.' });
  }
});

router.post('/gallery', async (req, res) => {
  try {
    const schema = z.object({
      title: z.string().trim().min(2).max(120),
      category: z.string().trim().min(2).max(60),
      caption: z.string().trim().max(300).optional(),
      imageUrl: z.string().trim().min(1).max(500),
      isOwnerPhoto: z.boolean().optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid gallery image.' });
      return;
    }
    const db = getDb();
    const [created] = await db
      .insert(galleryImages)
      .values({
        title: parsed.data.title,
        category: parsed.data.category,
        caption: parsed.data.caption || '',
        imageUrl: parsed.data.imageUrl,
        isOwnerPhoto: parsed.data.isOwnerPhoto ?? true,
        isActive: parsed.data.isActive ?? true,
      })
      .returning();
    res.status(201).json({ item: created });
  } catch (err) {
    console.error('Create gallery error:', err);
    res.status(500).json({ error: 'Failed to add gallery photo.' });
  }
});

router.put('/gallery/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      title: z.string().trim().min(2).max(120).optional(),
      category: z.string().trim().min(2).max(60).optional(),
      caption: z.string().trim().max(300).optional(),
      imageUrl: z.string().trim().min(1).max(500).optional(),
      isOwnerPhoto: z.boolean().optional(),
      isActive: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update.' });
      return;
    }
    const db = getDb();
    const [updated] = await db
      .update(galleryImages)
      .set(parsed.data)
      .where(eq(galleryImages.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Gallery item not found.' });
      return;
    }
    res.json({ item: updated });
  } catch (err) {
    console.error('Update gallery error:', err);
    res.status(500).json({ error: 'Failed to update gallery item.' });
  }
});

router.delete('/gallery/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    await db.delete(galleryImages).where(eq(galleryImages.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete gallery error:', err);
    res.status(500).json({ error: 'Failed to delete gallery item.' });
  }
});

// --- CUSTOMER LEADS ---
router.get('/leads', async (req, res) => {
  try {
    const db = getDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const consentOnly = req.query.consentOnly === 'true';

    const conditions = [];
    if (consentOnly) {
      conditions.push(eq(customerLeads.whatsappConsent, true));
    }
    if (search) {
      conditions.push(
        or(
          ilike(customerLeads.name, `%${search}%`),
          ilike(customerLeads.phone, `%${search}%`),
        ),
      );
    }

    const leads = await db
      .select()
      .from(customerLeads)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(customerLeads.createdAt));

    res.json({ leads });
  } catch (err) {
    console.error('Leads list error:', err);
    res.status(500).json({ error: 'Failed to load leads.' });
  }
});

router.get('/leads/export', async (_req, res) => {
  try {
    const db = getDb();
    const leads = await db.select().from(customerLeads).orderBy(desc(customerLeads.createdAt));
    const header = 'ID,Name,Phone,Birthday,WhatsAppConsent,ConsentTimestamp,Source,CreatedAt\n';
    const rows = leads
      .map((l) =>
        [
          l.id,
          `"${l.name.replace(/"/g, '""')}"`,
          `+91${l.phone}`,
          l.birthday || '',
          l.whatsappConsent ? 'YES' : 'NO',
          new Date(l.consentTimestamp).toISOString(),
          l.source,
          new Date(l.createdAt).toISOString(),
        ].join(','),
      )
      .join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="naidu-gari-leads.csv"');
    res.send(header + rows);
  } catch (err) {
    console.error('Leads export error:', err);
    res.status(500).json({ error: 'Failed to export leads.' });
  }
});

router.delete('/leads/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    await db.delete(customerLeads).where(eq(customerLeads.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete lead error:', err);
    res.status(500).json({ error: 'Failed to delete lead.' });
  }
});

// --- FESTIVAL WHATSAPP CAMPAIGNS ---
router.get('/campaigns', async (_req, res) => {
  try {
    const db = getDb();
    const campaigns = await db
      .select()
      .from(festivalCampaigns)
      .orderBy(desc(festivalCampaigns.createdAt));
    const optedInCustomers = await db
      .select({
        id: customerLeads.id,
        name: customerLeads.name,
        phone: customerLeads.phone,
        consentTimestamp: customerLeads.consentTimestamp,
      })
      .from(customerLeads)
      .where(eq(customerLeads.whatsappConsent, true))
      .orderBy(desc(customerLeads.createdAt));

    res.json({
      campaigns,
      optedInRecipients: optedInCustomers,
      cloudApiConfigured: isWhatsAppCloudConfigured(),
    });
  } catch (err) {
    console.error('Campaigns list error:', err);
    res.status(500).json({ error: 'Failed to load festival campaigns.' });
  }
});

router.post('/campaigns', async (req, res) => {
  try {
    const schema = z.object({
      festivalName: z.string().trim().min(2).max(60),
      title: z.string().trim().min(2).max(140),
      greetingMessage: z.string().trim().min(10).max(1200),
      promoOffer: z.string().trim().max(400).optional(),
      scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      status: z.enum(['Draft', 'Scheduled']).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid campaign.' });
      return;
    }

    const db = getDb();
    const [{ value: optedInCount }] = await db
      .select({ value: count() })
      .from(customerLeads)
      .where(eq(customerLeads.whatsappConsent, true));

    const [created] = await db
      .insert(festivalCampaigns)
      .values({
        festivalName: parsed.data.festivalName,
        title: parsed.data.title,
        greetingMessage: parsed.data.greetingMessage,
        promoOffer: parsed.data.promoOffer || '',
        scheduledDate: parsed.data.scheduledDate,
        status: parsed.data.status || 'Scheduled',
        targetAudienceCount: Number(optedInCount),
        deliveredCount: 0,
        deliveryMethod: isWhatsAppCloudConfigured() ? 'cloud_api' : 'click_to_whatsapp',
      })
      .returning();

    res.status(201).json({ campaign: created });
  } catch (err) {
    console.error('Create campaign error:', err);
    res.status(500).json({ error: 'Failed to create campaign.' });
  }
});

router.post('/campaigns/:id/dispatch', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      recipientLeadIds: z.array(z.number().int().positive()).optional(),
    });
    const parsed = schema.safeParse(req.body || {});
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid recipient selection.' });
      return;
    }

    const db = getDb();
    const [campaign] = await db
      .select()
      .from(festivalCampaigns)
      .where(eq(festivalCampaigns.id, id))
      .limit(1);

    if (!campaign) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }

    // Strict opt-in enforcement: NEVER message leads with whatsappConsent === false
    const allOptedIn = await db
      .select()
      .from(customerLeads)
      .where(eq(customerLeads.whatsappConsent, true));

    const recipients = parsed.data.recipientLeadIds?.length
      ? allOptedIn.filter((l) => parsed.data.recipientLeadIds!.includes(l.id))
      : allOptedIn;

    if (recipients.length === 0) {
      res.status(400).json({
        error: 'No opted-in recipients selected. Promotional messages require explicit WhatsApp consent.',
      });
      return;
    }

    const fullMessage = campaign.promoOffer
      ? `${campaign.greetingMessage}\n\nOffer: ${campaign.promoOffer}`
      : campaign.greetingMessage;

    if (isWhatsAppCloudConfigured()) {
      let delivered = 0;
      const errors: string[] = [];

      for (const r of recipients) {
        const result = await sendWhatsAppCloudMessage({
          recipientPhone10: r.phone,
          textMessage: `Namaste ${r.name}! ${fullMessage}`,
        });
        if (result.success) {
          delivered += 1;
        } else if (result.error) {
          errors.push(`${r.phone}: ${result.error}`);
        }
      }

      const confirmedSent = delivered > 0 && delivered === recipients.length;
      const status =
        delivered === recipients.length
          ? 'Sent via Cloud API'
          : delivered > 0
            ? 'Partially Sent'
            : 'Failed';

      const [updated] = await db
        .update(festivalCampaigns)
        .set({
          status,
          targetAudienceCount: recipients.length,
          deliveredCount: delivered,
          deliveryMethod: 'cloud_api',
          lastAttemptNote:
            errors.length > 0
              ? errors.slice(0, 3).join('; ')
              : `Confirmed Cloud API delivery to ${delivered} opted-in customer(s).`,
          sentAt: confirmedSent ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(eq(festivalCampaigns.id, campaign.id))
        .returning();

      res.json({
        mode: 'cloud_api',
        campaign: updated,
        delivered,
        total: recipients.length,
        errors,
      });
      return;
    }

    // Credentials unavailable: return Click-to-WhatsApp links and DO NOT mark as Sent!
    const links = generateClickToWhatsAppLinks(
      recipients,
      campaign.greetingMessage,
      campaign.promoOffer,
    );

    const [updated] = await db
      .update(festivalCampaigns)
      .set({
        status: 'Ready for WhatsApp (Manual Links)',
        targetAudienceCount: recipients.length,
        deliveredCount: 0,
        deliveryMethod: 'click_to_whatsapp',
        lastAttemptNote:
          'WhatsApp Business Cloud API credentials are not configured. Generated verified Click-to-WhatsApp links for manual sending.',
        sentAt: null,
        updatedAt: new Date(),
      })
      .where(eq(festivalCampaigns.id, campaign.id))
      .returning();

    res.json({
      mode: 'click_to_whatsapp',
      campaign: updated,
      links,
      note: 'WhatsApp Cloud API credentials are not set. Campaign is NOT marked sent; use the Click-to-WhatsApp buttons below to send manually.',
    });
  } catch (err) {
    console.error('Campaign dispatch error:', err);
    res.status(500).json({ error: 'Failed to prepare/dispatch campaign.' });
  }
});

router.delete('/campaigns/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    await db.delete(festivalCampaigns).where(eq(festivalCampaigns.id, id));
    res.json({ ok: true });
  } catch (err) {
    console.error('Delete campaign error:', err);
    res.status(500).json({ error: 'Failed to delete campaign.' });
  }
});

// --- CUSTOMERS & LOYALTY PROGRAM ---
router.get('/customers', async (req, res) => {
  try {
    const db = getDb();
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const customerList = await db
      .select()
      .from(customers)
      .where(
        search
          ? or(ilike(customers.name, `%${search}%`), ilike(customers.phone, `%${search}%`))
          : undefined,
      )
      .orderBy(desc(customers.updatedAt));

    const allRewards = await db.select().from(rewards).orderBy(desc(rewards.createdAt));
    const allOrders = await db
      .select({
        id: orders.id,
        orderCode: orders.orderCode,
        customerId: orders.customerId,
        subtotal: orders.subtotal,
        status: orders.status,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .orderBy(desc(orders.createdAt));

    const enriched = customerList.map((c) => ({
      ...c,
      rewards: allRewards.filter((r) => r.customerId === c.id),
      orders: allOrders.filter((o) => o.customerId === c.id),
    }));

    res.json({ customers: enriched });
  } catch (err) {
    console.error('Customers list error:', err);
    res.status(500).json({ error: 'Failed to load customers.' });
  }
});

router.post('/customers', async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(100),
      phone: z.string().trim().min(10).max(16),
      birthday: z.string().trim().optional().nullable(),
      whatsappConsent: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid name and Indian mobile number are required.' });
      return;
    }

    const normalized = normalizeIndianPhone(parsed.data.phone);
    if (!/^[6-9]\d{9}$/.test(normalized)) {
      res.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' });
      return;
    }

    const db = getDb();
    const existing = await db
      .select()
      .from(customers)
      .where(eq(customers.phone, normalized))
      .limit(1);

    if (existing.length > 0) {
      res.status(409).json({ error: 'Customer with this mobile number already exists.' });
      return;
    }

    const [created] = await db
      .insert(customers)
      .values({
        name: parsed.data.name,
        phone: normalized,
        birthday: parsed.data.birthday || null,
        whatsappConsent: Boolean(parsed.data.whatsappConsent),
        consentTimestamp: parsed.data.whatsappConsent ? new Date() : null,
      })
      .returning();

    res.status(201).json({ customer: created });
  } catch (err) {
    console.error('Create customer error:', err);
    res.status(500).json({ error: 'Failed to create customer.' });
  }
});

router.post('/loyalty/award', async (req, res) => {
  try {
    const schema = z.object({
      customerId: z.number().int().positive(),
      note: z.string().trim().max(250).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Valid customerId is required.' });
      return;
    }

    const result = await awardLoyaltyCredit({
      customerId: parsed.data.customerId,
      staffName: req.admin!.name,
      note: parsed.data.note || 'Verified dine-in / counter completed meal (+1)',
    });

    res.json(result);
  } catch (err) {
    console.error('Award loyalty error:', err);
    res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to award credit.' });
  }
});

router.post('/loyalty/birthday-coupon/:customerId', async (req, res) => {
  try {
    const customerId = Number(req.params.customerId);
    const coupon = await ensureBirthdayCouponIfEligible(customerId, true);
    if (!coupon) {
      res.status(400).json({ error: 'Customer must have a birthday saved to generate a birthday coupon.' });
      return;
    }
    res.status(201).json({ coupon });
  } catch (err) {
    console.error('Birthday coupon error:', err);
    res.status(500).json({ error: 'Failed to issue birthday coupon.' });
  }
});

router.post('/loyalty/rewards/:rewardId/redeem', async (req, res) => {
  try {
    const rewardId = Number(req.params.rewardId);
    const redeemed = await redeemRewardById(rewardId, req.admin!.name);
    res.json({ reward: redeemed });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Unable to redeem reward.',
    });
  }
});

router.get('/loyalty/overview', async (_req, res) => {
  try {
    const db = getDb();
    const recentRewards = await db
      .select({
        id: rewards.id,
        customerId: rewards.customerId,
        customerName: customers.name,
        customerPhone: customers.phone,
        rewardType: rewards.rewardType,
        title: rewards.title,
        couponCode: rewards.couponCode,
        discountPercent: rewards.discountPercent,
        status: rewards.status,
        validFrom: rewards.validFrom,
        validUntil: rewards.validUntil,
        redeemedAt: rewards.redeemedAt,
        redeemedByStaff: rewards.redeemedByStaff,
        createdAt: rewards.createdAt,
      })
      .from(rewards)
      .innerJoin(customers, eq(rewards.customerId, customers.id))
      .orderBy(desc(rewards.createdAt))
      .limit(100);

    const recentTransactions = await db
      .select({
        id: loyaltyTransactions.id,
        customerId: loyaltyTransactions.customerId,
        customerName: customers.name,
        customerPhone: customers.phone,
        type: loyaltyTransactions.type,
        creditsDelta: loyaltyTransactions.creditsDelta,
        note: loyaltyTransactions.note,
        staffName: loyaltyTransactions.staffName,
        createdAt: loyaltyTransactions.createdAt,
      })
      .from(loyaltyTransactions)
      .innerJoin(customers, eq(loyaltyTransactions.customerId, customers.id))
      .orderBy(desc(loyaltyTransactions.createdAt))
      .limit(100);

    res.json({ rewards: recentRewards, transactions: recentTransactions });
  } catch (err) {
    console.error('Loyalty overview error:', err);
    res.status(500).json({ error: 'Failed to load loyalty overview.' });
  }
});

// --- ONLINE PICKUP ORDERS ---
router.get('/orders', async (req, res) => {
  try {
    const db = getDb();
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conditions = [];
    if (status && status !== 'All') {
      conditions.push(eq(orders.status, status));
    }
    if (search) {
      conditions.push(
        or(
          ilike(orders.orderCode, `%${search}%`),
          ilike(orders.customerName, `%${search}%`),
          ilike(orders.phone, `%${search}%`),
        ),
      );
    }

    const orderList = await db
      .select()
      .from(orders)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(orders.createdAt));

    const allItems = await db.select().from(orderItems);
    const enriched = orderList.map((o) => ({
      ...o,
      items: allItems.filter((i) => i.orderId === o.id),
    }));

    res.json({ orders: enriched });
  } catch (err) {
    console.error('Admin orders error:', err);
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

router.patch('/orders/:id/status', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      status: z.enum(ORDER_STATUSES),
      rejectionReason: z.string().trim().max(300).optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const db = getDb();
    const [existing] = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const [updated] = await db
      .update(orders)
      .set({
        status: parsed.data.status,
        rejectionReason: parsed.data.rejectionReason ?? existing.rejectionReason,
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    let loyaltyResult = null;
    // Only award loyalty credit when order is genuinely Completed and not previously awarded
    if (
      parsed.data.status === 'Completed' &&
      !existing.loyaltyAwarded &&
      existing.customerId
    ) {
      await db
        .update(orders)
        .set({ loyaltyAwarded: true })
        .where(eq(orders.id, existing.id));

      await db
        .update(customers)
        .set({
          totalOrders: sql`${customers.totalOrders} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(customers.id, existing.customerId));

      loyaltyResult = await awardLoyaltyCredit({
        customerId: existing.customerId,
        orderId: existing.id,
        staffName: req.admin!.name,
        note: `Completed Pickup Order ${existing.orderCode}`,
      });
    }

    res.json({ order: updated, loyaltyResult });
  } catch (err) {
    console.error('Order status update error:', err);
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

// --- FEEDBACK MANAGEMENT ---
router.get('/feedback', async (req, res) => {
  try {
    const db = getDb();
    const ratingFilter = req.query.rating ? Number(req.query.rating) : null;
    const fromDate = typeof req.query.fromDate === 'string' ? req.query.fromDate : '';
    const toDate = typeof req.query.toDate === 'string' ? req.query.toDate : '';

    const conditions = [];
    if (ratingFilter && !Number.isNaN(ratingFilter)) {
      conditions.push(eq(feedback.overallRating, ratingFilter));
    }
    if (fromDate) {
      conditions.push(gte(feedback.createdAt, new Date(`${fromDate}T00:00:00.000Z`)));
    }
    if (toDate) {
      conditions.push(lte(feedback.createdAt, new Date(`${toDate}T23:59:59.999Z`)));
    }

    const list = await db
      .select()
      .from(feedback)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(feedback.createdAt));

    res.json({ feedback: list });
  } catch (err) {
    console.error('Admin feedback error:', err);
    res.status(500).json({ error: 'Failed to load feedback.' });
  }
});

router.patch('/feedback/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const schema = z.object({
      isResolved: z.boolean().optional(),
      adminResponse: z.string().trim().max(1000).optional(),
      isPublicApproved: z.boolean().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid feedback update.' });
      return;
    }

    const db = getDb();
    const [updated] = await db
      .update(feedback)
      .set({
        ...parsed.data,
        respondedAt: parsed.data.adminResponse ? new Date() : undefined,
      })
      .where(eq(feedback.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Feedback entry not found.' });
      return;
    }
    res.json({ feedback: updated });
  } catch (err) {
    console.error('Update feedback error:', err);
    res.status(500).json({ error: 'Failed to update feedback.' });
  }
});

// --- RESTAURANT, OPENING HOURS & WEBSITE SETTINGS ---
router.get('/settings', async (_req, res) => {
  try {
    const db = getDb();
    const [settings] = await db.select().from(restaurantSettings).limit(1);
    res.json({ settings });
  } catch (err) {
    console.error('Settings get error:', err);
    res.status(500).json({ error: 'Failed to load settings.' });
  }
});

router.put('/settings', async (req, res) => {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(120).optional(),
      tagline: z.string().trim().min(2).max(200).optional(),
      heroDescription: z.string().trim().min(5).max(500).optional(),
      aboutSummary: z.string().trim().min(5).max(1200).optional(),
      address: z.string().trim().min(5).max(300).optional(),
      phone: z.string().trim().min(6).max(30).optional(),
      whatsappNumber: z.string().trim().min(10).max(20).optional(),
      cuisines: z.array(z.string().trim().min(1)).optional(),
      specialities: z.array(z.string().trim().min(1)).optional(),
      approxPriceForTwo: z.number().int().min(50).max(10000).optional(),
      googleRating: z.string().trim().max(10).optional(),
      googleReviewCount: z.number().int().min(0).optional(),
      googleMapsUrl: z.string().trim().max(500).optional(),
      googleReviewsUrl: z.string().trim().max(500).optional(),
      openingDays: z.string().trim().max(100).optional(),
      lunchHours: z.string().trim().max(100).optional(),
      dinnerHours: z.string().trim().max(100).optional(),
      publicSiteUrl: z.string().trim().url().max(250).optional(),
      heroImageUrl: z.string().trim().max(500).optional(),
      logoUrl: z.string().trim().max(500).optional(),
      loyaltyMealsTarget: z.number().int().min(2).max(50).optional(),
      birthdayDiscountPercent: z.number().int().min(1).max(100).optional(),
      birthdayCouponValidityDays: z.number().int().min(1).max(90).optional(),
      socialInstagram: z.string().trim().max(300).optional(),
      socialFacebook: z.string().trim().max(300).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid settings.' });
      return;
    }

    const db = getDb();
    const [existing] = await db.select().from(restaurantSettings).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Settings record not found.' });
      return;
    }

    const [updated] = await db
      .update(restaurantSettings)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(restaurantSettings.id, existing.id))
      .returning();

    res.json({ settings: updated });
  } catch (err) {
    console.error('Settings update error:', err);
    res.status(500).json({ error: 'Failed to update settings.' });
  }
});

export default router;
