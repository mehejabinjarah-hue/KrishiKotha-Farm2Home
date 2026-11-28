import { describe, expect, it } from 'vitest';
import type { CartItemDTO } from '../shared/types.js';
import { recomputeCartSummary, resolveCouponInput } from '../src/lib/cartUtils.js';

function makeItem(overrides: Partial<CartItemDTO> & { product_id: string; unit_price_bdt: number; quantity: number }): CartItemDTO {
  return {
    id: `ci-${overrides.product_id}`,
    variant_id: `var-${overrides.product_id}`,
    product_slug: `slug-${overrides.product_id}`,
    product_name_en: 'Test Produce',
    product_name_bn: 'টেস্ট',
    variant_label_en: '500g',
    variant_label_bn: '৫০০ গ্রাম',
    unit_weight_grams: 500,
    compare_at_price_bdt: null,
    line_total_bdt: overrides.unit_price_bdt * overrides.quantity,
    stock_qty: 20,
    image_url: '/images/placeholder-product.svg',
    basket_eligible: true,
    farmer_name_en: 'Karim Mia',
    origin_district: 'Bogura',
    ...overrides,
  };
}

describe('cartUtils recomputeCartSummary', () => {
  it('recomputes subtotal, 15% weekly basket discount, coupon, and free delivery accurately on optimistic update', () => {
    const items = [
      makeItem({ product_id: 'p1', unit_price_bdt: 200, quantity: 2 }),
      makeItem({ product_id: 'p2', unit_price_bdt: 150, quantity: 1 }),
      makeItem({ product_id: 'p3', unit_price_bdt: 250, quantity: 1 }),
      makeItem({ product_id: 'p4', unit_price_bdt: 200, quantity: 1 }),
    ];
    // subtotal = 400 + 150 + 250 + 200 = 1000
    // 15% basket discount = 150 -> afterBasket = 850
    // KRISHI100 (-100) -> afterDiscounts = 750 (< 799) -> delivery = 60 -> total = 810
    const summary = recomputeCartSummary(items, 'KRISHI100', 'test-cart');
    expect(summary.item_count).toBe(5);
    expect(summary.subtotal_bdt).toBe(1000);
    expect(summary.basket_discount_bdt).toBe(150);
    expect(summary.coupon_discount_bdt).toBe(100);
    expect(summary.delivery_fee_bdt).toBe(60);
    expect(summary.total_bdt).toBe(810);
    expect(summary.items[0].line_total_bdt).toBe(400);
  });

  it('returns clean empty totals when all items are removed', () => {
    const empty = recomputeCartSummary([], null, 'test-cart');
    expect(empty.item_count).toBe(0);
    expect(empty.subtotal_bdt).toBe(0);
    expect(empty.total_bdt).toBe(0);
    expect(empty.coupon_code).toBeNull();
  });

  it('resolves KRISHI100 case-insensitively and rejects unknown codes', () => {
    expect(resolveCouponInput('krishi100')?.code).toBe('KRISHI100');
    expect(resolveCouponInput('INVALID')).toBeNull();
    expect(resolveCouponInput(null)).toBeNull();
  });
});
