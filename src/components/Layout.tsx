import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { HealthDTO } from '../../shared/types';
import { DHAKA_AREAS } from '../../shared/schemas';
import { useAppState } from '../hooks/useAppState';
import { useCart, useClearCart, useWishlist } from '../hooks/useStorefrontQueries';
import { formatBdt, formatDigits } from '../lib/format';
import { t } from '../lib/i18n';
import { AuthPanel } from './AuthPanel';
import { CartItemRow } from './CartItemRow';
import {
  Button,
  DemoBanner,
  EmptyState,
  Icon,
  LanguageToggle,
  Modal,
  ToastContainer,
} from './ui';

function useHealthStatus() {
  return useQuery<HealthDTO>({
    queryKey: ['health'],
    queryFn: async () => {
      const res = await fetch('/api/health');
      const json = await res.json();
      if (json && json.ok) return json.data as HealthDTO;
      return {
        status: 'degraded',
        mode: 'demo',
        supabaseConfigured: false,
        dbConnected: false,
        timestamp: new Date().toISOString(),
      };
    },
    staleTime: 60_000,
    retry: false,
  });
}

function BrandMark() {
  return (
    <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
      <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shadow-sm group-hover:bg-[#1d4b2f] transition-colors">
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2">
          <path
            d="M12 21c-4.5-2.5-7-6.5-7-11.5C5 5.8 8.2 3 12 3s7 2.8 7 6.5C19 14.5 16.5 18.5 12 21Z"
            fill="rgba(139,191,103,0.35)"
          />
          <path d="M12 21V9" strokeLinecap="round" />
          <path d="M12 14c-2-1.2-3.5-2.8-4-4.5" strokeLinecap="round" />
          <path d="M12 11.5c1.8-1 3.1-2.3 3.7-3.8" strokeLinecap="round" />
        </svg>
      </div>
      <div className="leading-tight">
        <span className="font-display text-lg font-extrabold tracking-tight text-primary block">
          KrishiKotha
        </span>
        <span className="font-bengali text-[11px] font-medium text-on-surface-variant block -mt-0.5">
          কৃষিকথা
        </span>
      </div>
    </Link>
  );
}

export function MiniCartDrawer() {
  const { lang, cartDrawerOpen, closeCartDrawer, isAuthenticated, isDemoMode, openAuthModal } =
    useAppState();
  const { data: cart } = useCart();
  const clearCart = useClearCart();
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && cartDrawerOpen) closeCartDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartDrawerOpen, closeCartDrawer]);

  if (!cartDrawerOpen) return null;

  const items = cart?.items ?? [];
  const threshold = cart?.free_delivery_threshold_bdt ?? 799;
  const remaining = cart?.amount_to_free_delivery_bdt ?? threshold;
  const progress = Math.min(
    100,
    Math.round(((threshold - remaining) / Math.max(1, threshold)) * 100)
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Basket"
      onClick={closeCartDrawer}
    >
      <div
        className="w-full max-w-md bg-white h-full flex flex-col shadow-soft-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-primary/10 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-ink">
              {lang === 'bn' ? 'আপনার ঝুড়ি' : 'Your Harvest Basket'}
            </h2>
            <p className="text-xs text-on-surface-variant tabular-nums">
              {formatDigits(cart?.item_count ?? 0, lang)}{' '}
              {lang === 'bn' ? 'টি পণ্য' : 'items'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {items.length > 0 && (
              <button
                type="button"
                disabled={clearCart.isPending}
                onClick={() => clearCart.mutate()}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-error hover:bg-cream transition-colors cursor-pointer disabled:opacity-50"
              >
                {lang === 'bn' ? 'সব সরান' : 'Clear'}
              </button>
            )}
            <button
              type="button"
              onClick={closeCartDrawer}
              aria-label="Close basket drawer"
              className="w-10 h-10 rounded-full hover:bg-cream flex items-center justify-center text-ink cursor-pointer"
            >
              <Icon name="close" />
            </button>
          </div>
        </div>

        {/* Free delivery meter */}
        <div className="px-5 py-3 bg-cream/80 border-b border-primary/10">
          <div className="flex items-center justify-between text-xs font-medium text-ink mb-1.5">
            <span>
              {remaining <= 0 ? (
                <span className="text-primary font-semibold">
                  {t(lang, 'freeDeliveryUnlocked')}
                </span>
              ) : (
                <>
                  <strong className="tabular-nums text-primary">
                    {formatBdt(remaining, lang)}
                  </strong>{' '}
                  {t(lang, 'awayFromFreeDelivery')}
                </>
              )}
            </span>
            <span className="tabular-nums text-on-surface-variant">{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-white overflow-hidden ghost-border">
            <div
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-2">
          {!isDemoMode && !isAuthenticated && items.length > 0 && (
            <div className="mt-2 mb-1 rounded-xl bg-cream/90 ghost-border px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
              <span className="text-ink/90">
                {lang === 'bn'
                  ? 'চেকআউট করতে গেস্ট বা সাইন ইন করুন।'
                  : 'Basket saved locally. Tap Guest / Sign In at checkout.'}
              </span>
              <button
                type="button"
                onClick={() => {
                  closeCartDrawer();
                  openAuthModal('Continue as Guest in one tap or sign in with Google/Email.');
                }}
                className="font-bold text-primary hover:underline shrink-0 cursor-pointer"
              >
                {lang === 'bn' ? 'প্রবেশ করুন' : 'Sign In'}
              </button>
            </div>
          )}

          {items.length === 0 ? (
            <div className="py-10">
              <EmptyState
                icon="shopping_basket"
                title={t(lang, 'emptyCartTitle')}
                subtitle={t(lang, 'emptyCartSubtitle')}
                action={
                  <Button
                    onClick={() => {
                      closeCartDrawer();
                      navigate('/shop');
                    }}
                  >
                    {t(lang, 'browseHarvest')}
                  </Button>
                }
              />
            </div>
          ) : (
            <div>
              {items.map((item) => (
                <CartItemRow key={item.id} item={item} compact />
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-primary/10 bg-cream/60 space-y-2.5">
            {cart && cart.basket_discount_bdt > 0 && (
              <div className="flex items-center justify-between text-xs font-semibold text-primary">
                <span>{t(lang, 'weeklyBasketSaving')}</span>
                <span className="tabular-nums">-{formatBdt(cart.basket_discount_bdt, lang)}</span>
              </div>
            )}
            {cart && cart.coupon_discount_bdt > 0 && (
              <div className="flex items-center justify-between text-xs font-semibold text-primary">
                <span>{t(lang, 'couponDiscount')}</span>
                <span className="tabular-nums">-{formatBdt(cart.coupon_discount_bdt, lang)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm font-medium text-ink">
              <span>{t(lang, 'subtotal')}</span>
              <span className="tabular-nums">{formatBdt(cart?.subtotal_bdt ?? 0, lang)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-on-surface-variant">
              <span>{t(lang, 'deliveryFee')}</span>
              <span className="tabular-nums font-medium">
                {cart?.delivery_fee_bdt === 0
                  ? t(lang, 'free')
                  : formatBdt(cart?.delivery_fee_bdt ?? 0, lang)}
              </span>
            </div>
            <div className="flex items-center justify-between text-base font-bold text-ink pt-1.5 border-t border-primary/10">
              <span>{t(lang, 'total')}</span>
              <span className="text-primary tabular-nums">{formatBdt(cart?.total_bdt ?? 0, lang)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Button
                variant="outline"
                onClick={() => {
                  closeCartDrawer();
                  navigate('/cart');
                }}
              >
                {lang === 'bn' ? 'পূর্ণ ঝুড়ি দেখুন' : 'View Basket'}
              </Button>
              <Button
                onClick={() => {
                  closeCartDrawer();
                  navigate('/checkout');
                }}
              >
                {lang === 'bn' ? 'চেকআউট' : 'Checkout'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    lang,
    area,
    setArea,
    isAuthenticated,
    isGuest,
    user,
    signOut,
    authModalOpen,
    authModalReason,
    openAuthModal,
    closeAuthModal,
    openCartDrawer,
  } = useAppState();
  const { data: cart } = useCart();
  const { data: wishlist = [] } = useWishlist();
  const { data: health } = useHealthStatus();

  const navigate = useNavigate();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    setSearchTerm(sp.get('q') ?? '');
  }, [location.search]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    navigate(trimmed ? `/shop?q=${encodeURIComponent(trimmed)}` : '/shop');
    setMobileSearchOpen(false);
  };

  const navItems = [
    { to: '/', label: t(lang, 'navHome') },
    { to: '/shop', label: t(lang, 'navShop') },
    { to: '/basket-builder', label: lang === 'bn' ? 'সাপ্তাহিক ঝুড়ি' : 'Weekly Basket' },
    { to: '/farmers', label: t(lang, 'navFarmers') },
    { to: '/traceability', label: t(lang, 'navTraceability') },
    { to: '/about', label: t(lang, 'navAbout') },
    { to: '/contact', label: t(lang, 'navContact') },
  ];

  const userDisplay = isGuest
    ? t(lang, 'guestLabel')
    : (user?.user_metadata?.full_name as string) ||
      user?.email?.split('@')[0] ||
      t(lang, 'signIn');

  const cartCount = cart?.item_count ?? 0;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      {/* Top Announcement Strip */}
      <div className="bg-primary text-white text-[11px] sm:text-xs py-2 px-4 text-center">
        <p className="max-w-[1280px] mx-auto font-medium leading-snug truncate">
          {t(lang, 'announcement')}
        </p>
      </div>

      {/* Honest Demo Preview Notice when Supabase is unconfigured */}
      <DemoBanner />

      {/* Main Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-primary/10">
        {/* Top Row */}
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <BrandMark />

            {/* Desktop Dhaka Area Selector */}
            <label className="hidden lg:flex items-center gap-1.5 rounded-lg bg-cream px-3 py-2 text-xs ghost-border shrink-0">
              <Icon name="location_on" className="text-[16px] text-primary" />
              <span className="text-on-surface-variant">{t(lang, 'deliverTo')}</span>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                aria-label="Select Dhaka delivery area"
                className="bg-transparent font-semibold text-ink focus:outline-none cursor-pointer"
              >
                {DHAKA_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Desktop Search Bar */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                aria-label="Search produce"
                className="w-full h-11 pl-4 pr-11 rounded-lg bg-cream/70 ghost-border text-sm placeholder:text-outline focus:bg-white"
              />
              <button
                type="submit"
                aria-label="Submit search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md bg-primary text-white flex items-center justify-center hover:bg-[#1d4b2f] cursor-pointer"
              >
                <Icon name="search" className="text-[18px]" />
              </button>
            </div>
          </form>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle compact />

            <Link
              to="/sell"
              className="hidden xl:inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline px-2 py-2 whitespace-nowrap"
            >
              {t(lang, 'becomeSeller')}
            </Link>

            <Link
              to="/wishlist"
              aria-label="Wishlist"
              className="relative hidden sm:flex w-11 h-11 rounded-lg hover:bg-cream items-center justify-center text-ink"
            >
              <Icon name="favorite_border" className="text-[21px]" />
              {wishlist.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-alert text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {wishlist.length}
                </span>
              )}
            </Link>

            {/* Mobile search toggle */}
            <button
              type="button"
              onClick={() => setMobileSearchOpen((v) => !v)}
              aria-label="Toggle search"
              className="md:hidden w-11 h-11 rounded-lg hover:bg-cream flex items-center justify-center text-ink cursor-pointer"
            >
              <Icon name="search" className="text-[22px]" />
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-1">
                <Link
                  to="/account"
                  className="inline-flex items-center gap-1.5 h-11 px-3 rounded-lg bg-cream ghost-border text-xs font-semibold text-ink hover:bg-[#ebe6d5] max-w-[140px]"
                >
                  <Icon name="person" className="text-[18px] text-primary shrink-0" />
                  <span className="truncate">{userDisplay}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => signOut()}
                  aria-label="Sign out"
                  title={t(lang, 'signOut')}
                  className="hidden sm:flex w-10 h-11 rounded-lg hover:bg-cream items-center justify-center text-on-surface-variant cursor-pointer"
                >
                  <Icon name="logout" className="text-[18px]" />
                </button>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  aria-label={t(lang, 'signIn')}
                  className="sm:hidden w-11 h-11 rounded-lg hover:bg-cream flex items-center justify-center text-ink cursor-pointer"
                >
                  <Icon name="person_outline" className="text-[22px]" />
                </button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => openAuthModal()}
                  className="hidden sm:inline-flex"
                >
                  <Icon name="person_outline" className="text-[18px]" />
                  {t(lang, 'signIn')}
                </Button>
              </>
            )}

            {/* Desktop Cart Drawer Trigger */}
            <button
              type="button"
              onClick={openCartDrawer}
              aria-label="Open basket"
              className="hidden md:inline-flex items-center gap-2 h-11 px-3.5 rounded-lg bg-primary text-white hover:bg-[#1d4b2f] text-xs font-semibold shadow-soft cursor-pointer whitespace-nowrap"
            >
              <Icon name="shopping_basket" className="text-[18px]" />
              <span className="tabular-nums">
                {formatDigits(cartCount, lang)}
                {cartCount > 0 && cart ? ` • ${formatBdt(cart.total_bdt, lang)}` : ''}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile collapsible search & Dhaka area bar */}
        {mobileSearchOpen && (
          <div className="md:hidden px-4 pb-3 pt-1 border-t border-primary/10 bg-white space-y-2">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full h-11 pl-3.5 pr-11 rounded-lg bg-cream/70 ghost-border text-sm"
              />
              <button
                type="submit"
                aria-label="Search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md bg-primary text-white flex items-center justify-center"
              >
                <Icon name="search" className="text-[18px]" />
              </button>
            </form>
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-1.5 text-ink font-medium">
                <Icon name="location_on" className="text-[16px] text-primary" />
                <span>{t(lang, 'deliverTo')}</span>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="bg-cream rounded px-2 py-1 font-semibold text-primary"
                >
                  {DHAKA_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              {!isAuthenticated && (
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="font-semibold text-primary underline"
                >
                  {t(lang, 'signIn')}
                </button>
              )}
            </div>
          </div>
        )}

        {/* Desktop Secondary Nav Row */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:block border-t border-primary/10 bg-cream/40"
        >
          <div className="max-w-[1280px] mx-auto px-6 h-11 flex items-center justify-between gap-4">
            <div className="flex items-center gap-6 overflow-x-auto no-scrollbar">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `text-xs font-semibold whitespace-nowrap py-2 transition-colors border-b-2 ${
                      isActive
                        ? 'text-primary border-primary'
                        : 'text-ink/80 border-transparent hover:text-primary'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            <Link
              to="/community-buying"
              className="text-xs font-semibold text-primary hover:underline whitespace-nowrap shrink-0 flex items-center gap-1"
            >
              <Icon name="apartment" className="text-[15px]" />
              {lang === 'bn' ? 'কমিউনিটি অর্ডার' : 'Community Buying'}
            </Link>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-20 md:pb-0">{children}</main>

      {/* Footer */}
      <footer className="bg-ink text-cream/90 mt-16 pb-24 md:pb-10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-12 pb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="font-display text-xl font-extrabold text-white">KrishiKotha</span>
              <span className="font-bengali text-sm text-secondary">কৃষিকথা</span>
            </div>
            <p className="text-xs text-cream/75 leading-relaxed">
              {t(lang, 'heroSubtitle')}
            </p>
            <p className="text-[11px] text-cream/60 leading-relaxed pt-1">
              Partner farmer names, hub logs, and district stories displayed on KrishiKotha are curated representative sample profiles showcasing regional Bangladesh sourcing.
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-white mb-3">
              {lang === 'bn' ? 'কেনাকাটা ও কৃষক' : 'Marketplace'}
            </h3>
            <ul className="space-y-2 text-xs text-cream/80">
              <li>
                <Link to="/shop" className="hover:text-secondary">
                  {t(lang, 'navShop')}
                </Link>
              </li>
              <li>
                <Link to="/basket-builder" className="hover:text-secondary">
                  {t(lang, 'buildYourBasket')}
                </Link>
              </li>
              <li>
                <Link to="/farmers" className="hover:text-secondary">
                  {t(lang, 'navFarmers')}
                </Link>
              </li>
              <li>
                <Link to="/traceability" className="hover:text-secondary">
                  {t(lang, 'navTraceability')}
                </Link>
              </li>
              <li>
                <Link to="/community-buying" className="hover:text-secondary">
                  {lang === 'bn' ? 'যৌথ অর্ডার' : 'Community Bulk Buying'}
                </Link>
              </li>
              <li>
                <Link to="/sell" className="hover:text-secondary">
                  {t(lang, 'becomeSeller')}
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-bold text-white mb-3">
              {lang === 'bn' ? 'সহায়তা ও নীতি' : 'Customer Care'}
            </h3>
            <ul className="space-y-2 text-xs text-cream/80">
              <li>
                <Link to="/delivery-schedule" className="hover:text-secondary">
                  Dhaka Delivery Schedule
                </Link>
              </li>
              <li>
                <Link to="/freshness-guarantee" className="hover:text-secondary">
                  100% Freshness Guarantee
                </Link>
              </li>
              <li>
                <Link to="/refund-policy" className="hover:text-secondary">
                  Refund & Replacement Policy
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-secondary">
                  Frequently Asked Questions
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-secondary">
                  Contact & Feedback
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-bold text-white">
              {lang === 'bn' ? 'ঢাকা ডিসপ্যাচ হাব' : 'Dhaka Dispatch Hubs'}
            </h3>
            <div className="text-xs text-cream/80 space-y-1.5">
              <p>Tejgaon Hub: Plot 14, Tejgaon Industrial Area, Dhaka 1208</p>
              <p>Uttara Hub: Road 7, Sector 4, Uttara, Dhaka 1230</p>
              <p className="font-semibold text-secondary pt-1">
                Hotline: +880 9612-445566 (7 AM – 9 PM)
              </p>
              <p>Email: hello@krishikotha.bd</p>
            </div>
            <div className="pt-2 flex flex-wrap gap-1.5 text-[11px]">
              <span className="px-2 py-1 rounded bg-white/10 text-cream">bKash (Demo)</span>
              <span className="px-2 py-1 rounded bg-white/10 text-cream">Nagad (Demo)</span>
              <span className="px-2 py-1 rounded bg-white/10 text-cream">Cash on Delivery</span>
              <span className="px-2 py-1 rounded bg-secondary/20 text-secondary">
                BSTI & Lab Tested
              </span>
            </div>
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 pt-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-cream/65">
          <p>© {new Date().getFullYear()} KrishiKotha (কৃষিকথা). Built for Bangladesh Farm-to-Home Traceability.</p>
          <div className="flex items-center gap-2">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                health?.dbConnected ? 'bg-secondary' : 'bg-tertiary'
              }`}
            />
            <span>
              {health?.dbConnected
                ? 'Live Supabase Database Connected'
                : 'Demo Preview Mode (Add Supabase keys to connect database)'}
            </span>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Tab Bar (5 tabs, <= 64px height) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur border-t border-primary/10 h-16 grid grid-cols-5"
      >
        <NavLink
          to="/"
          end
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`
          }
        >
          <Icon name="home" className="text-[20px]" />
          <span>{t(lang, 'navHome')}</span>
        </NavLink>
        <NavLink
          to="/shop"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`
          }
        >
          <Icon name="storefront" className="text-[20px]" />
          <span>{lang === 'bn' ? 'কেনাকাটা' : 'Shop'}</span>
        </NavLink>
        <NavLink
          to="/basket-builder"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`
          }
        >
          <Icon name="grid_view" className="text-[20px]" />
          <span>{lang === 'bn' ? 'ঝুড়ি প্যাক' : 'Basket'}</span>
        </NavLink>
        <NavLink
          to="/farmers"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
              isActive ? 'text-primary' : 'text-on-surface-variant'
            }`
          }
        >
          <Icon name="agriculture" className="text-[20px]" />
          <span>{lang === 'bn' ? 'কৃষক' : 'Farmers'}</span>
        </NavLink>
        <button
          type="button"
          onClick={openCartDrawer}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-ink cursor-pointer"
        >
          <div className="relative">
            <Icon name="shopping_basket" className="text-[20px] text-primary" />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-alert text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {cartCount}
              </span>
            )}
          </div>
          <span>{lang === 'bn' ? 'ঝুড়ি' : 'Cart'}</span>
        </button>
      </nav>

      {/* Global Drawers, Modals, and Toasts */}
      <MiniCartDrawer />

      <Modal
        open={authModalOpen}
        onClose={closeAuthModal}
        title={lang === 'bn' ? 'কৃষিকথায় সাইন ইন করুন' : 'Sign In to KrishiKotha'}
      >
        <AuthPanel reason={authModalReason} onSuccess={closeAuthModal} />
      </Modal>

      <ToastContainer />
    </div>
  );
}
