import type { CartItemDTO, CartSummaryDTO } from '../../shared/types';
import { calculateCartPricing, type CouponInput } from '../../server/pricing';
import { DEMO_PRODUCTS } from '../demo/sampleData';
import { apiRequest } from './apiClient';

export const LOCAL_CART_KEY = 'krishikotha_demo_cart';
export const LOCAL_COUPON_KEY = 'krishikotha_demo_coupon';
export const LOCAL_WISHLIST_KEY = 'krishikotha_demo_wishlist';
export const DEMO_GUEST_KEY = 'krishikotha_demo_guest';

export interface LocalCartSnapshot {
  variant_id: string;
  product_id: string;
  product_slug: string;
  product_name_en: string;
  product_name_bn: string;
  variant_label_en: string;
  variant_label_bn: string;
  unit_weight_grams: number;
  unit_price_bdt: number;
  compare_at_price_bdt: number | null;
  stock_qty: number;
  image_url: string;
  basket_eligible: boolean;
  farmer_name_en: string;
  origin_district: string;
}

export interface LocalCartEntry {
  id: string;
  variantId: string;
  quantity: number;
  snapshot?: LocalCartSnapshot;
}

export function readLocalCartRaw(): LocalCartEntry[] {
  try {
    const raw = JSON.parse(localStorage.getItem(LOCAL_CART_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export function writeLocalCartRaw(items: LocalCartEntry[]) {
  localStorage.setItem(LOCAL_CART_KEY, JSON.stringify(items));
  if (items.length === 0) {
    localStorage.removeItem(LOCAL_COUPON_KEY);
  }
}

export function readLocalCouponCode(): string | null {
  const code = localStorage.getItem(LOCAL_COUPON_KEY);
  return code ? code.trim().toUpperCase() : null;
}

export function writeLocalCouponCode(code: string | null) {
  if (!code) {
    localStorage.removeItem(LOCAL_COUPON_KEY);
  } else {
    localStorage.setItem(LOCAL_COUPON_KEY, code.trim().toUpperCase());
  }
}

export function clearLocalCart() {
  localStorage.removeItem(LOCAL_CART_KEY);
  localStorage.removeItem(LOCAL_COUPON_KEY);
}

export function resolveCouponInput(couponCode: string | null): CouponInput | null {
  if (!couponCode) return null;
  if (couponCode.toUpperCase() === 'KRISHI100') {
    return {
      code: 'KRISHI100',
      discountType: 'flat',
      discountValue: 100,
      minSubtotalBdt: 799,
      isActive: true,
    };
  }
  return null;
}

export function recomputeCartSummary(
  items: CartItemDTO[],
  couponCode: string | null,
  cartId = 'local-cart'
): CartSummaryDTO {
  const normalizedItems = items.map((item) => ({
    ...item,
    line_total_bdt: item.unit_price_bdt * item.quantity,
  }));

  const coupon = resolveCouponInput(couponCode);
  const pricing = calculateCartPricing(
    normalizedItems.map((i) => ({
      productId: i.product_id,
      unitPriceBdt: i.unit_price_bdt,
      quantity: i.quantity,
      basketEligible: i.basket_eligible,
    })),
    coupon
  );

  return {
    id: cartId,
    items: normalizedItems,
    item_count: pricing.itemCount,
    distinct_count: normalizedItems.length,
    subtotal_bdt: pricing.subtotalBdt,
    basket_discount_bdt: pricing.basketDiscountBdt,
    basket_eligible_distinct_count: pricing.basketEligibleDistinctCount,
    coupon_code: pricing.couponCode,
    coupon_discount_bdt: pricing.couponDiscountBdt,
    coupon_note: pricing.couponNote,
    delivery_fee_bdt: pricing.deliveryFeeBdt,
    free_delivery_threshold_bdt: pricing.freeDeliveryThresholdBdt,
    amount_to_free_delivery_bdt: pricing.amountToFreeDeliveryBdt,
    total_bdt: pricing.totalBdt,
  };
}

function findDemoVariantSnapshot(variantId: string): LocalCartSnapshot | null {
  for (const p of DEMO_PRODUCTS) {
    const v = p.variants.find((vr) => vr.id === variantId);
    if (v) {
      return {
        variant_id: v.id,
        product_id: p.id,
        product_slug: p.slug,
        product_name_en: p.name_en,
        product_name_bn: p.name_bn,
        variant_label_en: v.label_en,
        variant_label_bn: v.label_bn,
        unit_weight_grams: v.unit_weight_grams,
        unit_price_bdt: v.price_bdt,
        compare_at_price_bdt: v.compare_at_price_bdt,
        stock_qty: v.stock_qty,
        image_url: p.image_url,
        basket_eligible: p.basket_eligible,
        farmer_name_en: p.farmer_name_en,
        origin_district: p.origin_district,
      };
    }
  }
  return null;
}

export function buildLocalCartSummary(cartId = 'demo-cart'): CartSummaryDTO {
  const raw = readLocalCartRaw();
  const couponCode = readLocalCouponCode();
  const items: CartItemDTO[] = [];

  for (const entry of raw) {
    const snap = entry.snapshot ?? findDemoVariantSnapshot(entry.variantId);
    if (!snap) continue;
    items.push({
      id: entry.id,
      variant_id: snap.variant_id,
      product_id: snap.product_id,
      product_slug: snap.product_slug,
      product_name_en: snap.product_name_en,
      product_name_bn: snap.product_name_bn,
      variant_label_en: snap.variant_label_en,
      variant_label_bn: snap.variant_label_bn,
      unit_weight_grams: snap.unit_weight_grams,
      unit_price_bdt: snap.unit_price_bdt,
      compare_at_price_bdt: snap.compare_at_price_bdt,
      quantity: entry.quantity,
      line_total_bdt: snap.unit_price_bdt * entry.quantity,
      stock_qty: snap.stock_qty,
      image_url: snap.image_url,
      basket_eligible: snap.basket_eligible,
      farmer_name_en: snap.farmer_name_en,
      origin_district: snap.origin_district,
    });
  }

  return recomputeCartSummary(items, couponCode, cartId);
}

/**
 * Merges any pre-login local basket items and coupon into the authenticated Supabase cart.
 * Returns true if any items were synced.
 */
export async function syncLocalCartToServer(): Promise<boolean> {
  const raw = readLocalCartRaw();
  const coupon = readLocalCouponCode();
  if (raw.length === 0 && !coupon) return false;

  let syncedAny = false;
  for (const entry of raw) {
    try {
      await apiRequest('/api/cart/items', {
        method: 'POST',
        body: { variantId: entry.variantId, quantity: entry.quantity },
        requireAuth: true,
      });
      syncedAny = true;
    } catch {
      // Skip invalid or out-of-stock staged item without blocking remaining items
    }
  }

  if (coupon) {
    try {
      await apiRequest('/api/cart/coupon', {
        method: 'POST',
        body: { code: coupon },
        requireAuth: true,
      });
    } catch {
      // Ignore if coupon is ineligible
    }
  }

  clearLocalCart();
  return syncedAny;
}
