import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState';
import {
  useApplyCoupon,
  useCart,
  useClearCart,
  useRemoveCoupon,
  useWishlist,
} from '../hooks/useStorefrontQueries';
import { formatBdt, formatDigits } from '../lib/format';
import { t } from '../lib/i18n';
import { CartItemRow } from '../components/CartItemRow';
import { ProductCard } from '../components/ProductCard';
import {
  Breadcrumbs,
  Button,
  EmptyState,
  Icon,
  SkeletonCard,
} from '../components/ui';

export function CartPage() {
  const { lang, isAuthenticated, isDemoMode, openAuthModal } = useAppState();
  const { data: cart, isLoading } = useCart();
  const clearCart = useClearCart();
  const applyCoupon = useApplyCoupon();
  const removeCoupon = useRemoveCoupon();
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState('');

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-4">
          <SkeletonCard />
        </div>
        <div className="lg:col-span-4">
          <SkeletonCard />
        </div>
      </div>
    );
  }

  const items = cart?.items ?? [];
  const threshold = cart?.free_delivery_threshold_bdt ?? 799;
  const remaining = cart?.amount_to_free_delivery_bdt ?? threshold;
  const progress = Math.min(
    100,
    Math.round(((threshold - remaining) / Math.max(1, threshold)) * 100)
  );
  const eligibleCount = cart?.basket_eligible_distinct_count ?? 0;

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: lang === 'bn' ? 'হোম' : 'Home', to: '/' },
          { label: lang === 'bn' ? 'আপনার ঝুড়ি' : 'Shopping Basket' },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
          {lang === 'bn' ? 'আপনার ফসলের ঝুড়ি' : 'Your Harvest Basket'}
        </h1>
        {items.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            loading={clearCart.isPending}
            onClick={() => clearCart.mutate()}
            className="text-on-surface-variant hover:text-error"
          >
            <Icon name="delete_sweep" className="text-[18px]" />
            {lang === 'bn' ? 'ঝুড়ি খালি করুন' : 'Clear Basket'}
          </Button>
        )}
      </div>

      {!isDemoMode && !isAuthenticated && items.length > 0 && (
        <div className="rounded-2xl bg-cream ghost-border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 text-xs sm:text-sm text-ink">
            <Icon name="person_outline" className="text-[20px] text-primary shrink-0" />
            <span>
              {lang === 'bn'
                ? 'আপনার ঝুড়ির পণ্যগুলো ব্রাউজারে সংরক্ষিত আছে। চেকআউট করতে গেস্ট বা গুগল দিয়ে প্রবেশ করুন।'
                : 'Your basket is saved locally. Tap Continue as Guest or Sign In when ready to place your order.'}
            </span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              openAuthModal('Continue as Guest in one tap or sign in with Google/Email to checkout.')
            }
          >
            {lang === 'bn' ? 'গেস্ট / সাইন ইন' : 'Guest / Sign In'}
          </Button>
        </div>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon="shopping_basket"
          title={t(lang, 'emptyCartTitle')}
          subtitle={t(lang, 'emptyCartSubtitle')}
          action={<Button onClick={() => navigate('/shop')}>{t(lang, 'browseHarvest')}</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            <div className="rounded-2xl bg-cream ghost-border p-4 space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-ink mb-2">
                  <span>
                    {remaining <= 0
                      ? t(lang, 'freeDeliveryUnlocked')
                      : `${formatBdt(remaining, lang)} ${t(lang, 'awayFromFreeDelivery')}`}
                  </span>
                  <span className="tabular-nums text-primary">{progress}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-white overflow-hidden ghost-border">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-primary/10 text-xs">
                {eligibleCount >= 4 ? (
                  <span className="font-semibold text-primary inline-flex items-center gap-1.5">
                    <Icon name="verified" className="text-[16px]" />
                    {lang === 'bn'
                      ? 'সাপ্তাহিক ঝুড়িতে ১৫% ডিসকাউন্ট চালু হয়েছে!'
                      : '15% Weekly Basket saving unlocked!'}
                  </span>
                ) : (
                  <span className="text-on-surface-variant">
                    {lang === 'bn'
                      ? `আরও ${formatDigits(4 - eligibleCount, lang)}টি আলাদা ঝুড়ি-যোগ্য পণ্য যোগ করলে ১৫% ছাড় পাবেন।`
                      : `Add ${4 - eligibleCount} more distinct basket-eligible items to unlock 15% off.`}
                  </span>
                )}
                <Link to="/basket-builder" className="font-bold text-primary hover:underline">
                  {lang === 'bn' ? 'ঝুড়ি সাজান →' : 'Open Basket Builder →'}
                </Link>
              </div>
            </div>

            <div className="rounded-2xl bg-white ghost-border px-5 py-2">
              {items.map((item) => (
                <CartItemRow key={item.id} item={item} />
              ))}
            </div>
          </div>

          {/* Summary Sidebar */}
          <aside className="lg:col-span-4 rounded-2xl bg-white ghost-border p-6 space-y-5 sticky top-28 shadow-soft">
            <h2 className="font-display text-lg font-bold text-ink">
              {lang === 'bn' ? 'অর্ডার সারসংক্ষেপ' : 'Order Summary'}
            </h2>

            {/* Coupon Box */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-ink">
                Have a coupon code? (Try <code className="text-primary font-bold">KRISHI100</code> on ৳799+)
              </label>
              {cart?.coupon_code ? (
                <div className="flex items-center justify-between rounded-lg bg-secondary/15 border border-secondary/40 px-3 py-2 text-xs">
                  <span className="font-bold text-[#1F5032]">
                    Applied: {cart.coupon_code}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeCoupon.mutate()}
                    className="font-semibold text-error hover:underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!couponInput.trim()) return;
                    applyCoupon.mutate(couponInput);
                  }}
                  className="flex gap-2"
                >
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="KRISHI100"
                    className="flex-1 h-11 px-3 rounded-lg bg-cream/60 ghost-border text-sm uppercase"
                  />
                  <Button
                    type="submit"
                    variant="outline"
                    loading={applyCoupon.isPending}
                  >
                    Apply
                  </Button>
                </form>
              )}
              {cart?.coupon_note && (
                <p className="text-xs text-alert font-medium">{cart.coupon_note}</p>
              )}
            </div>

            <div className="space-y-2.5 text-sm border-t border-primary/10 pt-4">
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
              <div className="flex justify-between text-base font-extrabold text-ink pt-3 border-t border-primary/10">
                <span>{t(lang, 'total')}</span>
                <span className="text-primary tabular-nums">
                  {formatBdt(cart?.total_bdt ?? 0, lang)}
                </span>
              </div>
            </div>

            <Button size="lg" className="w-full" onClick={() => navigate('/checkout')}>
              {t(lang, 'checkout')}
              <Icon name="arrow_forward" className="text-[18px]" />
            </Button>

            <Link
              to="/shop"
              className="block text-center text-xs font-semibold text-primary hover:underline"
            >
              Continue shopping fresh produce
            </Link>
          </aside>
        </div>
      )}
    </div>
  );
}

export function WishlistPage() {
  const { lang, isAuthenticated, isDemoMode, openAuthModal } = useAppState();
  const { data: wishlist = [], isLoading } = useWishlist();
  const navigate = useNavigate();

  if (!isDemoMode && !isAuthenticated) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          icon="favorite_border"
          title="Sign in or Continue as Guest to save favorites"
          subtitle="Keep a shortlist of seasonal mangoes, organic greens, and bogura spices."
          action={
            <Button onClick={() => openAuthModal('Continue as Guest or sign in to view your wishlist.')}>
              Continue as Guest / Sign In
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: lang === 'bn' ? 'হোম' : 'Home', to: '/' },
          { label: lang === 'bn' ? 'পছন্দের তালিকা' : 'Saved Wishlist' },
        ]}
      />
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
        {lang === 'bn' ? 'আপনার পছন্দের তালিকা' : 'Your Saved Harvest Wishlist'}
      </h1>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : wishlist.length === 0 ? (
        <EmptyState
          icon="favorite_border"
          title="No saved produce yet"
          subtitle="Tap the heart icon on any vegetable, fruit, or spice pack to save it here."
          action={<Button onClick={() => navigate('/shop')}>Explore Fresh Harvest</Button>}
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
          {wishlist.map((w) => (
            <ProductCard key={w.id} product={w.product} />
          ))}
        </div>
      )}
    </div>
  );
}
