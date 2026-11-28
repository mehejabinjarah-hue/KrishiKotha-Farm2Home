import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { OrderDTO, PaymentMethod } from '../../shared/types';
import { createOrderSchema, DELIVERY_SLOTS, DHAKA_AREAS } from '../../shared/schemas';
import { useAppState } from '../hooks/useAppState';
import {
  useCart,
  useOrder,
  usePlaceOrder,
  useProfile,
} from '../hooks/useStorefrontQueries';
import { formatBdt } from '../lib/format';
import { t } from '../lib/i18n';
import { AuthPanel } from '../components/AuthPanel';
import {
  Badge,
  Breadcrumbs,
  Button,
  EmptyState,
  ErrorState,
  Icon,
  SafeImage,
} from '../components/ui';
import { z } from 'zod';

type CheckoutFormValues = z.infer<typeof createOrderSchema>;

const PAYMENT_OPTIONS: Array<{
  id: PaymentMethod;
  title: string;
  desc: string;
  icon: string;
}> = [
  {
    id: 'bkash',
    title: 'bKash (Demo Payment)',
    desc: 'Simulated mobile wallet confirmation — no charge',
    icon: 'account_balance_wallet',
  },
  {
    id: 'nagad',
    title: 'Nagad (Demo Payment)',
    desc: 'Simulated mobile wallet confirmation — no charge',
    icon: 'smartphone',
  },
  {
    id: 'card',
    title: 'Visa / Mastercard (Demo)',
    desc: 'Simulated card verification — no charge',
    icon: 'credit_card',
  },
  {
    id: 'cod',
    title: 'Cash on Delivery (Demo)',
    desc: 'Inspect morning freshness at your door',
    icon: 'payments',
  },
];

export function CheckoutPage() {
  const { lang, area, isAuthenticated, isDemoMode } = useAppState();
  const { data: cart, isLoading: cartLoading } = useCart();
  const { data: profile } = useProfile();
  const placeOrder = usePlaceOrder();
  const navigate = useNavigate();

  const idempotencyKeyRef = useRef<string>(
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `kk-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(createOrderSchema),
    defaultValues: {
      delivery_name: '',
      delivery_phone: '',
      delivery_address: '',
      delivery_area: area || 'Gulshan',
      delivery_slot: DELIVERY_SLOTS[0],
      payment_method: 'cod',
      notes: '',
    },
  });

  const selectedPayment = watch('payment_method');

  useEffect(() => {
    if (profile) {
      if (profile.full_name) setValue('delivery_name', profile.full_name);
      if (profile.phone) setValue('delivery_phone', profile.phone);
      if (profile.address_line) setValue('delivery_address', profile.address_line);
      if (profile.area) setValue('delivery_area', profile.area);
    }
  }, [profile, setValue]);

  const onSubmit = async (values: CheckoutFormValues) => {
    const order = await placeOrder.mutateAsync({
      ...values,
      idempotency_key: idempotencyKeyRef.current,
    });
    navigate(`/order-confirmation/${order.id}`);
  };

  if (!isDemoMode && !isAuthenticated) {
    const stagedCount = cart?.item_count ?? 0;
    return (
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="secondary">
            {stagedCount > 0
              ? `${stagedCount} ${stagedCount === 1 ? 'pack' : 'packs'} ready in your basket (${formatBdt(cart?.total_bdt ?? 0, lang)})`
              : 'Quick Guest & Member Checkout'}
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
            Sign in or Continue as Guest to Checkout
          </h1>
          <p className="text-sm text-on-surface-variant">
            No account creation required — tap <strong>Continue as Guest</strong> below to complete your demonstration order.
          </p>
        </div>
        <div className="rounded-2xl bg-white ghost-border shadow-soft p-6">
          <AuthPanel reason="Your basket items will sync automatically to your guest or member checkout." />
        </div>
      </div>
    );
  }

  if (cartLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12 text-center text-sm text-on-surface-variant">
        Loading your basket summary...
      </div>
    );
  }

  const items = cart?.items ?? [];
  if (items.length === 0) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          icon="shopping_basket"
          title={t(lang, 'emptyCartTitle')}
          subtitle="Add fresh produce to your basket before proceeding to checkout."
          action={<Button onClick={() => navigate('/shop')}>{t(lang, 'browseHarvest')}</Button>}
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Basket', to: '/cart' },
          { label: 'Checkout' },
        ]}
      />

      {/* Mandatory Demo Payment Notice */}
      <div className="rounded-xl bg-tertiary/20 border border-tertiary/40 px-4 py-3 flex items-center gap-3 text-xs sm:text-sm font-semibold text-ink">
        <Icon name="info" className="text-[20px] text-[#7c4d00] shrink-0" />
        <span>{t(lang, 'demoCheckoutNotice')}</span>
      </div>

      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
        {lang === 'bn' ? 'ডেলিভারি ও ডেমো চেকআউট' : 'Dhaka Delivery & Demo Checkout'}
      </h1>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          {/* Delivery Details */}
          <div className="rounded-2xl bg-white ghost-border p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-ink">
              1. Recipient & Dhaka Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Recipient Full Name *
                </label>
                <input
                  type="text"
                  {...register('delivery_name')}
                  placeholder="e.g. Tariq Hasan"
                  className="w-full h-12 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
                />
                {errors.delivery_name && (
                  <p className="text-xs text-error mt-1">{errors.delivery_name.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Bangladesh Mobile Number *
                </label>
                <input
                  type="tel"
                  {...register('delivery_phone')}
                  placeholder="01712345678"
                  className="w-full h-12 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
                />
                {errors.delivery_phone && (
                  <p className="text-xs text-error mt-1">{errors.delivery_phone.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Dhaka Neighborhood *
                </label>
                <select
                  {...register('delivery_area')}
                  className="w-full h-12 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
                >
                  {DHAKA_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
                {errors.delivery_area && (
                  <p className="text-xs text-error mt-1">{errors.delivery_area.message}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink mb-1">
                  Preferred Delivery Slot *
                </label>
                <select
                  {...register('delivery_slot')}
                  className="w-full h-12 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
                >
                  {DELIVERY_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                House, Road, Flat / Apartment Details *
              </label>
              <input
                type="text"
                {...register('delivery_address')}
                placeholder="House 18, Road 4, Flat 4B"
                className="w-full h-12 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
              />
              {errors.delivery_address && (
                <p className="text-xs text-error mt-1">{errors.delivery_address.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink mb-1">
                Delivery Instructions (Optional)
              </label>
              <textarea
                rows={2}
                {...register('notes')}
                placeholder="Call on arrival at main gate..."
                className="w-full p-3 rounded-lg bg-cream/40 ghost-border text-sm"
              />
            </div>
          </div>

          {/* Demo Payment Selector */}
          <div className="rounded-2xl bg-white ghost-border p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-ink">
                2. Demonstration Payment Method
              </h2>
              <Badge variant="tertiary">No Real Charge</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PAYMENT_OPTIONS.map((opt) => {
                const active = selectedPayment === opt.id;
                return (
                  <label
                    key={opt.id}
                    className={`rounded-xl p-3.5 flex items-start gap-3 cursor-pointer border transition-all ${
                      active
                        ? 'bg-cream border-primary shadow-soft'
                        : 'bg-white ghost-border hover:bg-cream/40'
                    }`}
                  >
                    <input
                      type="radio"
                      value={opt.id}
                      {...register('payment_method')}
                      className="mt-1 text-primary focus:ring-primary"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-display text-sm font-bold text-ink">
                        <Icon name={opt.icon} className="text-[17px] text-primary" />
                        <span>{opt.title}</span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-0.5">{opt.desc}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </div>

        {/* Order Totals */}
        <aside className="lg:col-span-5 rounded-2xl bg-white ghost-border p-6 space-y-4 sticky top-28">
          <h2 className="font-display text-lg font-bold text-ink">
            Order Summary ({items.length} packs)
          </h2>

          <div className="divide-y divide-primary/10 max-h-64 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-lg overflow-hidden bg-cream shrink-0">
                    <SafeImage
                      src={item.image_url}
                      alt={item.product_name_en}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-ink truncate">
                      {lang === 'bn' ? item.product_name_bn : item.product_name_en}
                    </p>
                    <p className="text-on-surface-variant">
                      {item.quantity} × {item.variant_label_en}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-ink tabular-nums shrink-0">
                  {formatBdt(item.line_total_bdt, lang)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm border-t border-primary/10 pt-4">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">{t(lang, 'subtotal')}</span>
              <span className="font-semibold tabular-nums">
                {formatBdt(cart?.subtotal_bdt ?? 0, lang)}
              </span>
            </div>
            {(cart?.basket_discount_bdt ?? 0) > 0 && (
              <div className="flex justify-between text-primary font-semibold">
                <span>{t(lang, 'weeklyBasketSaving')}</span>
                <span className="tabular-nums">
                  -{formatBdt(cart?.basket_discount_bdt ?? 0, lang)}
                </span>
              </div>
            )}
            {(cart?.coupon_discount_bdt ?? 0) > 0 && (
              <div className="flex justify-between text-primary font-semibold">
                <span>{t(lang, 'couponDiscount')}</span>
                <span className="tabular-nums">
                  -{formatBdt(cart?.coupon_discount_bdt ?? 0, lang)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-on-surface-variant">{t(lang, 'deliveryFee')}</span>
              <span className="font-semibold tabular-nums">
                {cart?.delivery_fee_bdt === 0
                  ? t(lang, 'free')
                  : formatBdt(cart?.delivery_fee_bdt ?? 0, lang)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-ink pt-3 border-t border-primary/10">
              <span>{t(lang, 'total')}</span>
              <span className="text-primary tabular-nums">
                {formatBdt(cart?.total_bdt ?? 0, lang)}
              </span>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            loading={placeOrder.isPending}
          >
            <Icon name="check_circle" className="text-[19px]" />
            Place Demonstration Order
          </Button>

          <p className="text-[11px] text-center text-on-surface-variant">
            {t(lang, 'demoCheckoutNotice')}
          </p>
        </aside>
      </form>
    </div>
  );
}

export function OrderConfirmationPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { isDemoMode, isGuest, lang } = useAppState();
  const { data: apiOrder, isLoading, isError, error } = useOrder(
    id === 'demo-order-preview' ? '' : id
  );

  const [demoOrder] = useState<OrderDTO | null>(() => {
    if (!isDemoMode && id !== 'demo-order-preview') return null;
    try {
      const raw = sessionStorage.getItem('krishikotha_last_demo_order');
      return raw ? (JSON.parse(raw) as OrderDTO) : null;
    } catch {
      return null;
    }
  });

  const order = id === 'demo-order-preview' || isDemoMode ? demoOrder : apiOrder;

  if (!isDemoMode && id !== 'demo-order-preview' && isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14 text-center text-sm text-on-surface-variant">
        Loading your order receipt...
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <ErrorState
          title="Order receipt unavailable"
          message={error instanceof Error ? error.message : 'Unable to locate this order.'}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="rounded-2xl bg-cream ghost-border p-6 sm:p-8 text-center space-y-3">
        <div className="w-14 h-14 rounded-full bg-primary text-white flex items-center justify-center mx-auto">
          <Icon name="check" className="text-[30px]" />
        </div>
        <Badge variant="tertiary">Demonstration Order • Payment Status: {order.payment_status}</Badge>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
          Thank you, {order.delivery_name}!
        </h1>
        <p className="text-sm text-on-surface-variant">
          Your harvest order <strong className="text-primary">{order.order_number}</strong> has been recorded for{' '}
          <strong>{order.delivery_area}</strong> ({order.delivery_slot}).
        </p>

        {isGuest && (
          <div className="rounded-xl bg-white ghost-border p-4 text-xs text-ink max-w-md mx-auto mt-3">
            You checked out as a Guest.{' '}
            <Link to="/account" className="font-bold text-primary underline">
              Upgrade your Guest account
            </Link>{' '}
            with Email or Google to access your order history from any device.
          </div>
        )}
      </div>

      <div className="rounded-2xl bg-white ghost-border p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-primary/10">
          <h2 className="font-display text-lg font-bold text-ink">Order Receipt</h2>
          <span className="text-xs font-semibold text-on-surface-variant uppercase">
            {order.payment_method}
          </span>
        </div>

        <div className="divide-y divide-primary/10">
          {order.items.map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-cream shrink-0">
                  <SafeImage
                    src={item.image_url}
                    alt={item.product_name_en}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-ink truncate">{item.product_name_en}</p>
                  <p className="text-xs text-on-surface-variant">
                    {item.quantity} × {item.variant_label}
                  </p>
                </div>
              </div>
              <span className="font-bold text-ink tabular-nums">
                {formatBdt(item.line_total_bdt, lang)}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-primary/10 pt-4 space-y-1.5 text-sm">
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Subtotal</span>
            <span className="tabular-nums">{formatBdt(order.subtotal_bdt, lang)}</span>
          </div>
          {order.basket_discount_bdt > 0 && (
            <div className="flex justify-between text-primary font-semibold">
              <span>Weekly Basket Saving (15%)</span>
              <span className="tabular-nums">-{formatBdt(order.basket_discount_bdt, lang)}</span>
            </div>
          )}
          {order.coupon_discount_bdt > 0 && (
            <div className="flex justify-between text-primary font-semibold">
              <span>Coupon ({order.coupon_code})</span>
              <span className="tabular-nums">-{formatBdt(order.coupon_discount_bdt, lang)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-on-surface-variant">Delivery Fee</span>
            <span className="tabular-nums">
              {order.delivery_fee_bdt === 0 ? 'Free' : formatBdt(order.delivery_fee_bdt, lang)}
            </span>
          </div>
          <div className="flex justify-between text-base font-extrabold text-ink pt-2 border-t border-primary/10">
            <span>Total</span>
            <span className="text-primary tabular-nums">{formatBdt(order.total_bdt, lang)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/shop">
          <Button variant="outline">Browse More Fresh Harvest</Button>
        </Link>
        {!isDemoMode && (
          <Link to="/account/orders">
            <Button>View Order History</Button>
          </Link>
        )}
      </div>
    </div>
  );
}
