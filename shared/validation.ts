import { z } from 'zod';

/**
 * Normalizes Indian mobile numbers to 10 digits (stripping +91, 91, 0, spaces, hyphens).
 */
export function normalizeIndianPhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianPhone(input: string): boolean {
  const normalized = normalizeIndianPhone(input);
  return /^[6-9]\d{9}$/.test(normalized);
}

export function formatIndianPhoneDisplay(phone10: string): string {
  const normalized = normalizeIndianPhone(phone10);
  if (normalized.length === 10) {
    return `+91 ${normalized.slice(0, 5)} ${normalized.slice(5)}`;
  }
  return phone10;
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const cleanDigits = phoneDigits.replace(/\D/g, '');
  const fullNumber = cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
  return `https://wa.me/${fullNumber}?text=${encodeURIComponent(message)}`;
}

export const indianPhoneSchema = z
  .string()
  .trim()
  .refine(isValidIndianPhone, 'Please enter a valid 10-digit Indian mobile number (starting with 6-9).');

export const leadCreateSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name (at least 2 characters)').max(100),
  phone: indianPhoneSchema,
  birthday: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine(
      (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
      'Birthday must be in YYYY-MM-DD format',
    ),
  whatsappConsent: z.boolean().refine((v) => v === true, {
    message: 'WhatsApp marketing consent is required to receive offers and festival wishes.',
  }),
  source: z.string().trim().max(50).optional(),
});

export const feedbackCreateSchema = z.object({
  customerName: z.string().trim().max(100).optional().nullable(),
  phone: z
    .string()
    .trim()
    .optional()
    .nullable()
    .refine((val) => !val || isValidIndianPhone(val), 'Enter a valid 10-digit Indian mobile number'),
  foodRating: z.number().int().min(1).max(5),
  serviceRating: z.number().int().min(1).max(5),
  cleanlinessRating: z.number().int().min(1).max(5),
  overallRating: z.number().int().min(1).max(5),
  comments: z.string().trim().min(3, 'Please share brief written feedback').max(1500),
  wouldRecommend: z.boolean(),
});

export const orderCreateSchema = z.object({
  customerName: z.string().trim().min(2, 'Name is required').max(100),
  phone: indianPhoneSchema,
  pickupDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a valid pickup date'),
  pickupTime: z.string().trim().min(3, 'Select a pickup time').max(40),
  specialInstructions: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        menuItemId: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1, 'Cart cannot be empty'),
});
