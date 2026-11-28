import { describe, expect, it } from 'vitest';
import {
  addToCartSchema,
  createInquirySchema,
  createOrderSchema,
  productsQuerySchema,
} from '../shared/schemas.js';

describe('shared Zod schemas', () => {
  it('validates addToCartSchema with strict bounds', () => {
    const ok = addToCartSchema.safeParse({
      variantId: '550e8400-e29b-41d4-a716-446655440000',
      quantity: 3,
    });
    expect(ok.success).toBe(true);

    const tooMany = addToCartSchema.safeParse({
      variantId: '550e8400-e29b-41d4-a716-446655440000',
      quantity: 51,
    });
    expect(tooMany.success).toBe(false);

    const extraField = addToCartSchema.safeParse({
      variantId: '550e8400-e29b-41d4-a716-446655440000',
      quantity: 1,
      price_bdt: 1,
    });
    expect(extraField.success).toBe(false);
  });

  it('validates Bangladesh mobile numbers in createOrderSchema and rejects tampered fields', () => {
    const valid = createOrderSchema.safeParse({
      delivery_name: 'Nusrat Jahan',
      delivery_phone: '01712345678',
      delivery_address: 'House 12, Road 5, Dhanmondi',
      delivery_area: 'Dhanmondi',
      delivery_slot: 'Morning Harvest (10:00 AM – 1:00 PM)',
      payment_method: 'bkash',
    });
    expect(valid.success).toBe(true);

    const badPhone = createOrderSchema.safeParse({
      delivery_name: 'Nusrat Jahan',
      delivery_phone: '12345',
      delivery_address: 'House 12, Road 5, Dhanmondi',
      delivery_area: 'Dhanmondi',
      delivery_slot: 'Morning Harvest (10:00 AM – 1:00 PM)',
      payment_method: 'cod',
    });
    expect(badPhone.success).toBe(false);

    const tamperedTotal = createOrderSchema.safeParse({
      delivery_name: 'Nusrat Jahan',
      delivery_phone: '01712345678',
      delivery_address: 'House 12, Road 5, Dhanmondi',
      delivery_area: 'Dhanmondi',
      delivery_slot: 'Morning Harvest (10:00 AM – 1:00 PM)',
      payment_method: 'cod',
      total_bdt: 1,
    });
    expect(tamperedTotal.success).toBe(false);
  });

  it('validates productsQuerySchema defaults and inquiry schema', () => {
    const q = productsQuerySchema.parse({});
    expect(q.page).toBe(1);
    expect(q.pageSize).toBe(12);
    expect(q.sort).toBe('freshest');

    const inquiry = createInquirySchema.safeParse({
      type: 'seller',
      name: 'Abdul Karim',
      phone: '+8801711223344',
      message: 'We harvest fresh deshi tomatoes in Bogura.',
    });
    expect(inquiry.success).toBe(true);
  });
});
