import { z } from 'zod';

export const DHAKA_AREAS = [
  'Gulshan',
  'Dhanmondi',
  'Uttara',
  'Banani',
  'Mirpur',
  'Bashundhara R/A',
  'Mohammadpur',
  'Badda',
  'Motijheel',
  'Wari',
] as const;

export const DELIVERY_SLOTS = [
  'Morning Harvest (10:00 AM – 1:00 PM)',
  'Afternoon Express (2:00 PM – 5:00 PM)',
  'Evening Home Slot (5:30 PM – 8:30 PM)',
] as const;

export const farmingPracticeSchema = z.enum([
  'organic',
  'pesticide_free',
  'gap_certified',
  'conventional_verified',
]);

export const sortOptionSchema = z.enum([
  'freshest',
  'price_asc',
  'price_desc',
  'rating',
  'popular',
]);

export const harvestWindowSchema = z.enum(['today', '12h', 'preorder']);

export const productsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().trim().max(80).optional(),
  district: z.string().trim().max(80).optional(),
  practice: farmingPracticeSchema.optional(),
  harvest: harvestWindowSchema.optional(),
  minPrice: z.coerce.number().int().min(0).max(50000).optional(),
  maxPrice: z.coerce.number().int().min(0).max(50000).optional(),
  sort: sortOptionSchema.default('freshest'),
  featured: z
    .union([z.literal('true'), z.literal('false'), z.boolean()])
    .transform((v) => v === true || v === 'true')
    .optional(),
  page: z.coerce.number().int().min(1).max(200).default(1),
  pageSize: z.coerce.number().int().min(1).max(48).default(12),
});

export const addToCartSchema = z
  .object({
    variantId: z.string().uuid('Invalid product pack variant ID'),
    quantity: z.number().int().min(1, 'Minimum quantity is 1').max(50, 'Maximum quantity is 50'),
  })
  .strict();

export const updateCartItemSchema = z
  .object({
    quantity: z.number().int().min(0, 'Quantity cannot be negative').max(50, 'Maximum quantity is 50'),
  })
  .strict();

export const applyCouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, 'Please enter a valid coupon code')
      .max(32, 'Coupon code is too long')
      .transform((v) => v.toUpperCase()),
  })
  .strict();

export const wishlistAddSchema = z
  .object({
    productId: z.string().uuid('Invalid product ID'),
  })
  .strict();

export const updateProfileSchema = z
  .object({
    full_name: z.string().trim().min(1, 'Full name is required').max(120).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^(?:\+?88)?01[3-9]\d{8}$|^$/, 'Enter a valid Bangladesh mobile number (e.g. 01712345678)')
      .optional(),
    address_line: z.string().trim().max(250).optional(),
    area: z.string().trim().min(1).max(80).optional(),
    city: z.string().trim().min(1).max(60).optional(),
    postal_code: z.string().trim().max(20).optional(),
    preferred_language: z.enum(['en', 'bn']).optional(),
  })
  .strict();

export const createOrderSchema = z
  .object({
    delivery_name: z.string().trim().min(2, 'Recipient name is required').max(120),
    delivery_phone: z
      .string()
      .trim()
      .regex(/^(?:\+?88)?01[3-9]\d{8}$/, 'Enter a valid 11-digit Bangladesh mobile number (e.g. 01712345678)'),
    delivery_address: z.string().trim().min(5, 'Please provide your house, road, and flat details').max(250),
    delivery_area: z.string().trim().min(2, 'Please select a Dhaka delivery area').max(80),
    delivery_slot: z.string().trim().min(3, 'Please choose a delivery time slot').max(100),
    payment_method: z.enum(['cod', 'bkash', 'nagad', 'card']),
    notes: z.string().trim().max(300).optional(),
    idempotency_key: z.string().trim().min(8).max(80).optional(),
  })
  .strict();

export const createInquirySchema = z
  .object({
    type: z.enum(['contact', 'seller', 'community_building']),
    name: z.string().trim().min(2, 'Name is required').max(120),
    email: z.string().trim().email('Please enter a valid email address').max(140).optional().or(z.literal('')),
    phone: z
      .string()
      .trim()
      .regex(/^(?:\+?88)?01[3-9]\d{8}$/, 'Enter a valid Bangladesh phone number (e.g. 01712345678)'),
    message: z.string().trim().min(5, 'Please enter a short message (at least 5 characters)').max(1500),
    extra: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  })
  .strict();
