import { createOrderSchema } from '../../shared/schemas.js';
import type { OrderDTO, OrderItemDTO, OrderStatus, PaymentMethod } from '../../shared/types.js';
import type { AuthContext } from '../auth.js';
import { ApiError } from '../http.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapOrderRow(row: any): OrderDTO {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const items: OrderItemDTO[] = (row.order_items ?? []).map((item: any) => ({
    id: String(item.id),
    product_id: String(item.product_id),
    variant_id: String(item.variant_id),
    product_name_en: String(item.product_name_en),
    product_name_bn: String(item.product_name_bn),
    variant_label: String(item.variant_label),
    unit_price_bdt: Number(item.unit_price_bdt),
    quantity: Number(item.quantity),
    line_total_bdt: Number(item.line_total_bdt),
    image_url: String(item.image_url),
  }));

  return {
    id: String(row.id),
    order_number: String(row.order_number),
    status: row.status as OrderStatus,
    payment_method: row.payment_method as PaymentMethod,
    payment_status: String(row.payment_status),
    subtotal_bdt: Number(row.subtotal_bdt),
    basket_discount_bdt: Number(row.basket_discount_bdt),
    coupon_code: row.coupon_code ? String(row.coupon_code) : null,
    coupon_discount_bdt: Number(row.coupon_discount_bdt),
    delivery_fee_bdt: Number(row.delivery_fee_bdt),
    total_bdt: Number(row.total_bdt),
    delivery_name: String(row.delivery_name),
    delivery_phone: String(row.delivery_phone),
    delivery_address: String(row.delivery_address),
    delivery_area: String(row.delivery_area),
    delivery_slot: String(row.delivery_slot),
    notes: row.notes ? String(row.notes) : null,
    created_at: String(row.created_at),
    items,
  };
}

export async function handleCreateOrder(auth: AuthContext, body: unknown): Promise<OrderDTO> {
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    throw new ApiError(
      400,
      'VALIDATION_ERROR',
      'Please verify your delivery information.',
      parsed.error.flatten()
    );
  }

  const input = parsed.data;
  const { data: orderId, error } = await auth.supabase.rpc('place_order', {
    p_delivery_name: input.delivery_name,
    p_delivery_phone: input.delivery_phone,
    p_delivery_address: input.delivery_address,
    p_delivery_area: input.delivery_area,
    p_delivery_slot: input.delivery_slot,
    p_payment_method: input.payment_method,
    p_notes: input.notes ?? null,
    p_idempotency_key: input.idempotency_key ?? null,
  });

  if (error || !orderId) {
    const msg = error?.message || 'Unable to complete order.';
    if (msg.includes('EMPTY_CART')) {
      throw new ApiError(400, 'EMPTY_CART', 'Your basket is empty.');
    }
    if (msg.includes('INSUFFICIENT_STOCK')) {
      const clean = msg.replace(/^INSUFFICIENT_STOCK:\s*/, '');
      throw new ApiError(409, 'INSUFFICIENT_STOCK', clean);
    }
    if (msg.includes('PRODUCT_UNAVAILABLE')) {
      throw new ApiError(409, 'PRODUCT_UNAVAILABLE', msg.replace(/^PRODUCT_UNAVAILABLE:\s*/, ''));
    }
    throw new ApiError(500, 'ORDER_FAILED', 'Unable to place your demonstration order.');
  }

  return handleGetOrder(auth, String(orderId));
}

export async function handleListOrders(auth: AuthContext): Promise<OrderDTO[]> {
  const { data, error } = await auth.supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('user_id', auth.user.id)
    .order('created_at', { ascending: false });

  if (error) {
    throw new ApiError(500, 'DB_ERROR', 'Unable to load your order history.');
  }

  return (data ?? []).map(mapOrderRow);
}

export async function handleGetOrder(auth: AuthContext, orderId: string): Promise<OrderDTO> {
  const { data, error } = await auth.supabase
    .from('orders')
    .select('*, order_items(*)')
    .eq('id', orderId)
    .eq('user_id', auth.user.id)
    .maybeSingle();

  if (error || !data) {
    throw new ApiError(404, 'ORDER_NOT_FOUND', 'Order not found.');
  }

  return mapOrderRow(data);
}
