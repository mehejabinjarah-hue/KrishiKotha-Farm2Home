export interface PricingLineInput {
  productId: string;
  unitPriceBdt: number;
  quantity: number;
  basketEligible: boolean;
}

export interface CouponInput {
  code: string;
  discountType: 'flat' | 'percent';
  discountValue: number;
  minSubtotalBdt: number;
  isActive: boolean;
  expiresAt?: string | null;
}

export interface PricingResult {
  subtotalBdt: number;
  basketDiscountBdt: number;
  basketEligibleDistinctCount: number;
  couponCode: string | null;
  couponDiscountBdt: number;
  couponNote: string | null;
  deliveryFeeBdt: number;
  freeDeliveryThresholdBdt: number;
  amountToFreeDeliveryBdt: number;
  totalBdt: number;
  itemCount: number;
}

export const FREE_DELIVERY_THRESHOLD_BDT = 799;
export const STANDARD_DELIVERY_FEE_BDT = 60;
export const BASKET_MIN_DISTINCT_PRODUCTS = 4;
export const BASKET_DISCOUNT_RATE = 0.15;

/**
 * Authoritative BDT integer pricing engine.
 * Mirrors the PostgreSQL `place_order` function 1:1 so cart preview,
 * checkout summary, and saved order totals are always identical.
 */
export function calculateCartPricing(
  lines: PricingLineInput[],
  coupon: CouponInput | null = null,
  now: Date = new Date()
): PricingResult {
  if (lines.length === 0) {
    return {
      subtotalBdt: 0,
      basketDiscountBdt: 0,
      basketEligibleDistinctCount: 0,
      couponCode: coupon?.code ?? null,
      couponDiscountBdt: 0,
      couponNote: coupon ? 'Add produce to apply coupon' : null,
      deliveryFeeBdt: 0,
      freeDeliveryThresholdBdt: FREE_DELIVERY_THRESHOLD_BDT,
      amountToFreeDeliveryBdt: FREE_DELIVERY_THRESHOLD_BDT,
      totalBdt: 0,
      itemCount: 0,
    };
  }

  let subtotalBdt = 0;
  let eligibleSubtotalBdt = 0;
  let itemCount = 0;
  const eligibleProductIds = new Set<string>();

  for (const line of lines) {
    const qty = Math.max(0, Math.trunc(line.quantity));
    const price = Math.max(0, Math.trunc(line.unitPriceBdt));
    if (qty <= 0) continue;

    const lineTotal = price * qty;
    subtotalBdt += lineTotal;
    itemCount += qty;

    if (line.basketEligible) {
      eligibleSubtotalBdt += lineTotal;
      eligibleProductIds.add(line.productId);
    }
  }

  const basketEligibleDistinctCount = eligibleProductIds.size;
  const basketDiscountBdt =
    basketEligibleDistinctCount >= BASKET_MIN_DISTINCT_PRODUCTS
      ? Math.round(eligibleSubtotalBdt * BASKET_DISCOUNT_RATE)
      : 0;

  const afterBasket = Math.max(0, subtotalBdt - basketDiscountBdt);

  let couponCode: string | null = null;
  let couponDiscountBdt = 0;
  let couponNote: string | null = null;

  if (coupon) {
    const isExpired = coupon.expiresAt ? new Date(coupon.expiresAt).getTime() <= now.getTime() : false;
    if (!coupon.isActive || isExpired) {
      couponNote = 'Coupon code is inactive or expired.';
    } else if (subtotalBdt < coupon.minSubtotalBdt) {
      couponCode = coupon.code;
      couponNote = `Add ৳${coupon.minSubtotalBdt - subtotalBdt} more to unlock ${coupon.code}.`;
    } else {
      couponCode = coupon.code;
      const rawDiscount =
        coupon.discountType === 'flat'
          ? coupon.discountValue
          : Math.round((afterBasket * coupon.discountValue) / 100);
      couponDiscountBdt = Math.min(Math.max(0, Math.trunc(rawDiscount)), afterBasket);
      couponNote = `Coupon ${coupon.code} applied (-৳${couponDiscountBdt}).`;
    }
  }

  const afterDiscounts = Math.max(0, afterBasket - couponDiscountBdt);
  const deliveryFeeBdt =
    afterDiscounts >= FREE_DELIVERY_THRESHOLD_BDT ? 0 : STANDARD_DELIVERY_FEE_BDT;
  const amountToFreeDeliveryBdt = Math.max(0, FREE_DELIVERY_THRESHOLD_BDT - afterDiscounts);
  const totalBdt = Math.max(0, afterDiscounts + deliveryFeeBdt);

  return {
    subtotalBdt,
    basketDiscountBdt,
    basketEligibleDistinctCount,
    couponCode,
    couponDiscountBdt,
    couponNote,
    deliveryFeeBdt,
    freeDeliveryThresholdBdt: FREE_DELIVERY_THRESHOLD_BDT,
    amountToFreeDeliveryBdt,
    totalBdt,
    itemCount,
  };
}
