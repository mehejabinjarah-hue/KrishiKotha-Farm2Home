import {
  addToCartSchema,
  applyCouponSchema,
  updateCartItemSchema,
} from '../../shared/schemas.js';
import type { CartItemDTO, CartSummaryDTO } from '../../shared/types.js';
import type { AuthContext } from '../auth.js';
import { ApiError } from '../http.js';
import { calculateCartPricing, type CouponInput } from '../pricing.js';

async function ensureUserCart(auth: AuthContext): Promise<{ id: string; coupon_code: string | null }> {
  const { data: existing, error: selErr } = await auth.supabase
    .from('carts')
    .select('id, coupon_code')
    .eq('user_id', auth.user.id)
    .maybeSingle();

  if (selErr) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to read shopping basket.');
  }
  if (existing) {
    return existing;
  }

  const { data: created, error: insErr } = await auth.supabase
    .from('carts')
    .insert({ user_id: auth.user.id })
    .select('id, coupon_code')
    .single();

  if (insErr || !created) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to create shopping basket.');
  }
  return created;
}

async function resolveCoupon(
  auth: AuthContext,
  couponCode: string | null
): Promise<CouponInput | null> {
  if (!couponCode) return null;
  const { data, error } = await auth.supabase.rpc('validate_coupon_for_user', {
    p_code: couponCode,
  });
  if (error || !data || !data.valid) {
    return {
      code: couponCode,
      discountType: 'flat',
      discountValue: 0,
      minSubtotalBdt: 0,
      isActive: false,
    };
  }
  return {
    code: String(data.code),
    discountType: data.discount_type === 'percent' ? 'percent' : 'flat',
    discountValue: Number(data.discount_value),
    minSubtotalBdt: Number(data.min_subtotal_bdt),
    isActive: true,
  };
}

export async function handleGetCart(auth: AuthContext): Promise<CartSummaryDTO> {
  const cart = await ensureUserCart(auth);

  const { data: rawItems, error } = await auth.supabase
    .from('cart_items')
    .select(
      `
      id,
      variant_id,
      quantity,
      product_variants!inner (
        id,
        product_id,
        label_en,
        label_bn,
        unit_weight_grams,
        price_bdt,
        compare_at_price_bdt,
        stock_qty,
        products!inner (
          id,
          slug,
          name_en,
          name_bn,
          image_url,
          origin_district,
          basket_eligible,
          is_active,
          farmers:farmer_id(name_en)
        )
      )
    `
    )
    .eq('cart_id', cart.id)
    .order('created_at', { ascending: true });

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to load basket items.');
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: CartItemDTO[] = (rawItems ?? []).map((row: any) => {
    const pv = row.product_variants;
    const prod = pv.products;
    const unitPrice = Number(pv.price_bdt);
    const qty = Number(row.quantity);
    return {
      id: String(row.id),
      variant_id: String(pv.id),
      product_id: String(prod.id),
      product_slug: String(prod.slug),
      product_name_en: String(prod.name_en),
      product_name_bn: String(prod.name_bn),
      variant_label_en: String(pv.label_en),
      variant_label_bn: String(pv.label_bn),
      unit_weight_grams: Number(pv.unit_weight_grams),
      unit_price_bdt: unitPrice,
      compare_at_price_bdt:
        pv.compare_at_price_bdt !== null ? Number(pv.compare_at_price_bdt) : null,
      quantity: qty,
      line_total_bdt: unitPrice * qty,
      stock_qty: Number(pv.stock_qty),
      image_url: String(prod.image_url),
      basket_eligible: Boolean(prod.basket_eligible),
      farmer_name_en: String(prod.farmers?.name_en ?? ''),
      origin_district: String(prod.origin_district),
    };
  });

  const coupon = await resolveCoupon(auth, cart.coupon_code);
  const pricing = calculateCartPricing(
    items.map((i) => ({
      productId: i.product_id,
      unitPriceBdt: i.unit_price_bdt,
      quantity: i.quantity,
      basketEligible: i.basket_eligible,
    })),
    coupon
  );

  return {
    id: cart.id,
    items,
    item_count: pricing.itemCount,
    distinct_count: items.length,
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

export async function handleAddCartItem(auth: AuthContext, body: unknown): Promise<CartSummaryDTO> {
  const parsed = addToCartSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid item or quantity.', parsed.error.flatten());
  }
  const { variantId, quantity } = parsed.data;
  const cart = await ensureUserCart(auth);

  const { data: variant, error: varErr } = await auth.supabase
    .from('product_variants')
    .select('id, label_en, stock_qty, products!inner(name_en, is_active)')
    .eq('id', variantId)
    .single();

  if (varErr || !variant) {
    throw new ApiError(404, 'VARIANT_NOT_FOUND', 'Selected pack option was not found.');
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const productInfo = (variant as any).products;
  if (!productInfo?.is_active) {
    throw new ApiError(409, 'PRODUCT_UNAVAILABLE', 'This produce item is currently unavailable.');
  }

  const { data: existingItem } = await auth.supabase
    .from('cart_items')
    .select('id, quantity')
    .eq('cart_id', cart.id)
    .eq('variant_id', variantId)
    .maybeSingle();

  const nextQty = (existingItem?.quantity ?? 0) + quantity;
  if (nextQty > 50) {
    throw new ApiError(400, 'MAX_QUANTITY_EXCEEDED', 'Maximum 50 packs per item allowed.');
  }
  if (variant.stock_qty < nextQty) {
    throw new ApiError(
      409,
      'INSUFFICIENT_STOCK',
      `Only ${variant.stock_qty} left of ${productInfo.name_en} (${variant.label_en}).`
    );
  }

  if (existingItem) {
    const { error: updErr } = await auth.supabase
      .from('cart_items')
      .update({ quantity: nextQty })
      .eq('id', existingItem.id);
    if (updErr) throw new ApiError(500, 'DB_ERROR', 'Unable to update basket quantity.');
  } else {
    const { error: insErr } = await auth.supabase
      .from('cart_items')
      .insert({ cart_id: cart.id, variant_id: variantId, quantity: nextQty });
    if (insErr) throw new ApiError(500, 'DB_ERROR', 'Unable to add item to basket.');
  }

  return handleGetCart(auth);
}

export async function handleUpdateCartItem(
  auth: AuthContext,
  itemId: string,
  body: unknown
): Promise<CartSummaryDTO> {
  const parsed = updateCartItemSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid quantity.', parsed.error.flatten());
  }
  const { quantity } = parsed.data;
  const cart = await ensureUserCart(auth);

  const { data: item, error: itemErr } = await auth.supabase
    .from('cart_items')
    .select('id, variant_id, product_variants!inner(label_en, stock_qty, products!inner(name_en))')
    .eq('id', itemId)
    .eq('cart_id', cart.id)
    .maybeSingle();

  if (itemErr || !item) {
    throw new ApiError(404, 'CART_ITEM_NOT_FOUND', 'Basket item not found.');
  }

  if (quantity === 0) {
    await auth.supabase.from('cart_items').delete().eq('id', itemId).eq('cart_id', cart.id);
    const { count } = await auth.supabase
      .from('cart_items')
      .select('id', { count: 'exact', head: true })
      .eq('cart_id', cart.id);
    if (!count) {
      await auth.supabase.from('carts').update({ coupon_code: null }).eq('id', cart.id);
    }
    return handleGetCart(auth);
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pv = (item as any).product_variants;
  if (pv.stock_qty < quantity) {
    throw new ApiError(
      409,
      'INSUFFICIENT_STOCK',
      `Only ${pv.stock_qty} left of ${pv.products?.name_en ?? 'item'} (${pv.label_en}).`
    );
  }

  const { error: updErr } = await auth.supabase
    .from('cart_items')
    .update({ quantity })
    .eq('id', itemId)
    .eq('cart_id', cart.id);

  if (updErr) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to update quantity.');
  }

  return handleGetCart(auth);
}

export async function handleDeleteCartItem(auth: AuthContext, itemId: string): Promise<CartSummaryDTO> {
  const cart = await ensureUserCart(auth);
  const { error } = await auth.supabase
    .from('cart_items')
    .delete()
    .eq('id', itemId)
    .eq('cart_id', cart.id);

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to remove item from basket.');
  }

  const { count } = await auth.supabase
    .from('cart_items')
    .select('id', { count: 'exact', head: true })
    .eq('cart_id', cart.id);
  if (!count) {
    await auth.supabase.from('carts').update({ coupon_code: null }).eq('id', cart.id);
  }

  return handleGetCart(auth);
}

export async function handleClearCart(auth: AuthContext): Promise<CartSummaryDTO> {
  const cart = await ensureUserCart(auth);
  await auth.supabase.from('cart_items').delete().eq('cart_id', cart.id);
  await auth.supabase.from('carts').update({ coupon_code: null }).eq('id', cart.id);
  return handleGetCart(auth);
}

export async function handleApplyCoupon(auth: AuthContext, body: unknown): Promise<CartSummaryDTO> {
  const parsed = applyCouponSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Please enter a valid coupon code.', parsed.error.flatten());
  }

  const cart = await ensureUserCart(auth);
  const { data, error } = await auth.supabase.rpc('validate_coupon_for_user', {
    p_code: parsed.data.code,
  });

  if (error || !data || !data.valid) {
    throw new ApiError(422, 'INVALID_COUPON', data?.reason || 'Coupon code is invalid or expired.');
  }

  const { error: updErr } = await auth.supabase
    .from('carts')
    .update({ coupon_code: String(data.code) })
    .eq('id', cart.id);

  if (updErr) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to apply coupon.');
  }

  return handleGetCart(auth);
}

export async function handleRemoveCoupon(auth: AuthContext): Promise<CartSummaryDTO> {
  const cart = await ensureUserCart(auth);
  await auth.supabase.from('carts').update({ coupon_code: null }).eq('id', cart.id);
  return handleGetCart(auth);
}
