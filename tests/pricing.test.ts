import { describe, expect, it } from 'vitest';
import {
  calculateCartPricing,
  FREE_DELIVERY_THRESHOLD_BDT,
  STANDARD_DELIVERY_FEE_BDT,
  type CouponInput,
} from '../server/pricing.js';

const krishi100Coupon: CouponInput = {
  code: 'KRISHI100',
  discountType: 'flat',
  discountValue: 100,
  minSubtotalBdt: 799,
  isActive: true,
};

describe('calculateCartPricing', () => {
  it('returns zero totals for an empty cart', () => {
    const res = calculateCartPricing([]);
    expect(res.subtotalBdt).toBe(0);
    expect(res.basketDiscountBdt).toBe(0);
    expect(res.couponDiscountBdt).toBe(0);
    expect(res.deliveryFeeBdt).toBe(0);
    expect(res.totalBdt).toBe(0);
    expect(res.itemCount).toBe(0);
  });

  it('charges ৳60 delivery fee when subtotal is ৳798 (just below threshold)', () => {
    const res = calculateCartPricing([
      { productId: 'p1', unitPriceBdt: 798, quantity: 1, basketEligible: false },
    ]);
    expect(res.subtotalBdt).toBe(798);
    expect(res.deliveryFeeBdt).toBe(STANDARD_DELIVERY_FEE_BDT);
    expect(res.amountToFreeDeliveryBdt).toBe(1);
    expect(res.totalBdt).toBe(798 + 60);
  });

  it('waives delivery fee at exact ৳799 threshold', () => {
    const res = calculateCartPricing([
      { productId: 'p1', unitPriceBdt: 799, quantity: 1, basketEligible: false },
    ]);
    expect(res.subtotalBdt).toBe(FREE_DELIVERY_THRESHOLD_BDT);
    expect(res.deliveryFeeBdt).toBe(0);
    expect(res.amountToFreeDeliveryBdt).toBe(0);
    expect(res.totalBdt).toBe(799);
  });

  it('applies 15% Weekly Basket Saving when >= 4 distinct basket_eligible products are in cart', () => {
    const res = calculateCartPricing([
      { productId: 'p1', unitPriceBdt: 80, quantity: 1, basketEligible: true },
      { productId: 'p2', unitPriceBdt: 110, quantity: 1, basketEligible: true },
      { productId: 'p3', unitPriceBdt: 55, quantity: 1, basketEligible: true },
      { productId: 'p4', unitPriceBdt: 45, quantity: 1, basketEligible: true },
      { productId: 'p5', unitPriceBdt: 65, quantity: 1, basketEligible: true },
    ]);
    // 80 + 110 + 55 + 45 + 65 = 355; 15% of 355 = 53.25 -> 53
    expect(res.subtotalBdt).toBe(355);
    expect(res.basketEligibleDistinctCount).toBe(5);
    expect(res.basketDiscountBdt).toBe(53);
    expect(res.deliveryFeeBdt).toBe(60);
    expect(res.totalBdt).toBe(355 - 53 + 60);
  });

  it('does NOT apply basket discount for < 4 distinct basket_eligible products even with qty >= 4', () => {
    const res = calculateCartPricing([
      { productId: 'p1', unitPriceBdt: 100, quantity: 4, basketEligible: true },
    ]);
    expect(res.basketEligibleDistinctCount).toBe(1);
    expect(res.basketDiscountBdt).toBe(0);
  });

  it('applies KRISHI100 only when subtotal >= ৳799 and computes delivery after discounts', () => {
    const below = calculateCartPricing(
      [{ productId: 'p1', unitPriceBdt: 700, quantity: 1, basketEligible: false }],
      krishi100Coupon
    );
    expect(below.couponDiscountBdt).toBe(0);
    expect(below.couponNote).toContain('99');

    const atThreshold = calculateCartPricing(
      [{ productId: 'p1', unitPriceBdt: 850, quantity: 1, basketEligible: false }],
      krishi100Coupon
    );
    expect(atThreshold.couponDiscountBdt).toBe(100);
    // After discount: 750 < 799 -> delivery fee 60
    expect(atThreshold.deliveryFeeBdt).toBe(60);
    expect(atThreshold.totalBdt).toBe(810);

    const freeAfterDiscount = calculateCartPricing(
      [{ productId: 'p1', unitPriceBdt: 900, quantity: 1, basketEligible: false }],
      krishi100Coupon
    );
    expect(freeAfterDiscount.couponDiscountBdt).toBe(100);
    expect(freeAfterDiscount.deliveryFeeBdt).toBe(0);
    expect(freeAfterDiscount.totalBdt).toBe(800);
  });

  it('ignores expired or inactive coupons', () => {
    const res = calculateCartPricing(
      [{ productId: 'p1', unitPriceBdt: 1000, quantity: 1, basketEligible: false }],
      { ...krishi100Coupon, isActive: false }
    );
    expect(res.couponDiscountBdt).toBe(0);
    expect(res.couponCode).toBeNull();
  });
});
