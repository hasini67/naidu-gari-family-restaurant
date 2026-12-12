import crypto from 'node:crypto';
import { and, desc, eq, sql } from 'drizzle-orm';
import { getDb } from '../db/index.js';
import {
  customers,
  loyaltyTransactions,
  restaurantSettings,
  rewards,
} from '../db/schema.js';
import { normalizeIndianPhone } from '../../shared/validation.js';

function generateCouponCode(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function getLoyaltyConfig() {
  const db = getDb();
  const [settings] = await db.select().from(restaurantSettings).limit(1);
  return {
    mealsTarget: settings?.loyaltyMealsTarget ?? 10,
    birthdayDiscountPercent: settings?.birthdayDiscountPercent ?? 15,
    birthdayValidityDays: settings?.birthdayCouponValidityDays ?? 14,
  };
}

export async function upsertCustomer(params: {
  name: string;
  phone: string;
  birthday?: string | null;
  whatsappConsent?: boolean;
}) {
  const db = getDb();
  const normalizedPhone = normalizeIndianPhone(params.phone);
  const existing = await db
    .select()
    .from(customers)
    .where(eq(customers.phone, normalizedPhone))
    .limit(1);

  if (existing.length > 0) {
    const cur = existing[0];
    const [updated] = await db
      .update(customers)
      .set({
        name: params.name.trim() || cur.name,
        birthday: params.birthday || cur.birthday,
        whatsappConsent:
          typeof params.whatsappConsent === 'boolean'
            ? params.whatsappConsent || cur.whatsappConsent
            : cur.whatsappConsent,
        consentTimestamp:
          params.whatsappConsent && !cur.consentTimestamp ? new Date() : cur.consentTimestamp,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, cur.id))
      .returning();
    return updated;
  }

  const [created] = await db
    .insert(customers)
    .values({
      name: params.name.trim(),
      phone: normalizedPhone,
      birthday: params.birthday || null,
      whatsappConsent: Boolean(params.whatsappConsent),
      consentTimestamp: params.whatsappConsent ? new Date() : null,
    })
    .returning();

  return created;
}

/**
 * Awards +1 loyalty credit for a verified completed meal/order.
 * Unlocks a Free Meal reward whenever credits reach loyaltyMealsTarget (default 10).
 */
export async function awardLoyaltyCredit(params: {
  customerId: number;
  orderId?: number | null;
  staffName?: string;
  note?: string;
}) {
  const db = getDb();
  const config = await getLoyaltyConfig();

  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, params.customerId))
    .limit(1);
  if (!customer) throw new Error('Customer not found');

  const newCreditsRaw = customer.loyaltyCredits + 1;
  const unlockedFreeMeal = newCreditsRaw >= config.mealsTarget;
  const remainingCredits = unlockedFreeMeal ? newCreditsRaw - config.mealsTarget : newCreditsRaw;

  const [updatedCustomer] = await db
    .update(customers)
    .set({
      loyaltyCredits: remainingCredits,
      totalMealsCompleted: sql`${customers.totalMealsCompleted} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(customers.id, customer.id))
    .returning();

  await db.insert(loyaltyTransactions).values({
    customerId: customer.id,
    orderId: params.orderId ?? null,
    type: 'earned',
    creditsDelta: 1,
    note: params.note || 'Completed meal credit (+1)',
    staffName: params.staffName || 'System',
  });

  let createdReward = null;
  if (unlockedFreeMeal) {
    const today = new Date().toISOString().slice(0, 10);
    const validUntil = new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10);
    const [reward] = await db
      .insert(rewards)
      .values({
        customerId: customer.id,
        rewardType: 'free_meal',
        title: `Every ${config.mealsTarget}th Meal Free Reward`,
        couponCode: generateCouponCode('NG-FREE'),
        discountPercent: 100,
        status: 'available',
        validFrom: today,
        validUntil,
      })
      .returning();

    await db.insert(loyaltyTransactions).values({
      customerId: customer.id,
      orderId: params.orderId ?? null,
      type: 'adjustment',
      creditsDelta: -config.mealsTarget,
      note: `Unlocked Free Meal Reward (${reward.couponCode}) after ${config.mealsTarget} meals`,
      staffName: params.staffName || 'System',
    });

    createdReward = reward;
  }

  return { customer: updatedCustomer, unlockedReward: createdReward };
}

/**
 * Checks if customer has a birthday in the current month or upcoming window and issues
 * a yearly birthday coupon if not already issued this year.
 */
export async function ensureBirthdayCouponIfEligible(customerId: number, forceIssue = false) {
  const db = getDb();
  const [customer] = await db
    .select()
    .from(customers)
    .where(eq(customers.id, customerId))
    .limit(1);

  if (!customer || !customer.birthday) return null;

  const parts = customer.birthday.split('-');
  if (parts.length !== 3) return null;
  const bMonth = Number(parts[1]);
  const bDay = Number(parts[2]);

  const now = new Date();
  const currentYear = now.getFullYear();

  const existingThisYear = await db
    .select()
    .from(rewards)
    .where(
      and(
        eq(rewards.customerId, customer.id),
        eq(rewards.rewardType, 'birthday_discount'),
      ),
    )
    .orderBy(desc(rewards.createdAt));

  const alreadyIssued = existingThisYear.some((r) => r.validFrom.startsWith(String(currentYear)));
  if (alreadyIssued) return existingThisYear[0];

  // Eligible automatically if birthday is in the current month or within 7 days, or when staff issues
  const birthdayThisYear = new Date(currentYear, bMonth - 1, bDay);
  const diffDays = Math.abs((birthdayThisYear.getTime() - now.getTime()) / 86400000);
  const sameMonth = now.getMonth() + 1 === bMonth;

  if (!forceIssue && !sameMonth && diffDays > 7) {
    return null;
  }

  const config = await getLoyaltyConfig();
  const validFrom = now.toISOString().slice(0, 10);
  const validUntil = new Date(Date.now() + config.birthdayValidityDays * 86400000)
    .toISOString()
    .slice(0, 10);

  const [coupon] = await db
    .insert(rewards)
    .values({
      customerId: customer.id,
      rewardType: 'birthday_discount',
      title: `Birthday Special ${config.birthdayDiscountPercent}% Off`,
      couponCode: generateCouponCode(`NG-BDAY-${currentYear}`),
      discountPercent: config.birthdayDiscountPercent,
      status: 'available',
      validFrom,
      validUntil,
    })
    .returning();

  return coupon;
}

/**
 * Atomically redeems an available reward, preventing duplicate redemption.
 */
export async function redeemRewardById(rewardId: number, staffName: string) {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);

  const [existing] = await db
    .select()
    .from(rewards)
    .where(eq(rewards.id, rewardId))
    .limit(1);

  if (!existing) {
    throw new Error('Reward not found');
  }
  if (existing.status !== 'available') {
    throw new Error(`Reward already ${existing.status}`);
  }
  if (existing.validUntil < today) {
    await db
      .update(rewards)
      .set({ status: 'expired' })
      .where(eq(rewards.id, rewardId));
    throw new Error('Reward has expired');
  }

  const [updated] = await db
    .update(rewards)
    .set({
      status: 'redeemed',
      redeemedAt: new Date(),
      redeemedByStaff: staffName || 'Admin Staff',
    })
    .where(and(eq(rewards.id, rewardId), eq(rewards.status, 'available')))
    .returning();

  if (!updated) {
    throw new Error('Reward could not be redeemed (already used)');
  }

  await db.insert(loyaltyTransactions).values({
    customerId: updated.customerId,
    orderId: null,
    type: 'redeemed',
    creditsDelta: 0,
    note: `Redeemed ${updated.title} (${updated.couponCode})`,
    staffName: staffName || 'Admin Staff',
  });

  return updated;
}
