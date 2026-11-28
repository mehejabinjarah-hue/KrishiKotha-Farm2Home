import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DHAKA_AREAS } from '../../shared/schemas';
import { useAppState } from '../hooks/useAppState';
import {
  useOrder,
  useOrders,
  useProfile,
  useUpdateProfile,
} from '../hooks/useStorefrontQueries';
import { formatBdt } from '../lib/format';
import { supabase } from '../lib/supabaseClient';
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

export function LoginPage() {
  const { isAuthenticated, lang } = useAppState();
  const navigate = useNavigate();
  const redirectTarget = React.useMemo(() => {
    const sp = new URLSearchParams(window.location.search);
    const r = sp.get('redirect');
    return r && r.startsWith('/') ? r : '/account';
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectTarget, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectTarget]);

  const highlights = [
    {
      icon: 'wb_sunny',
      titleEn: '5 AM Harvest, Evening Dhaka Delivery',
      titleBn: 'ভোর ৫টার ফসল সন্ধ্যায় ঢাকায়',
      desc: 'Picked fresh from Bogura, Rajshahi, and Savar partner farms.',
    },
    {
      icon: 'handshake',
      titleEn: '82% Direct Farmer Payout',
      titleBn: 'বিক্রির ৮২% সরাসরি কৃষকের হাতে',
      desc: 'Every pack includes transparent farmer attribution & hub logs.',
    },
    {
      icon: 'shopping_basket',
      titleEn: 'Instant Guest Basket & Checkout',
      titleBn: 'অ্যাকাউন্ট ছাড়াই গেস্ট কেনাকাটা',
      desc: 'Shop immediately as a Guest and optionally save your account later.',
    },
  ];

  return (
    <div className="bg-gradient-to-b from-cream/80 via-surface to-surface py-8 sm:py-14">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6">
        <div className="rounded-3xl bg-white ghost-border shadow-soft-lg overflow-hidden grid grid-cols-1 lg:grid-cols-12">
          {/* Left Editorial Farm Panel */}
          <div className="lg:col-span-6 bg-primary text-white p-7 sm:p-10 flex flex-col justify-between gap-8 relative overflow-hidden">
            <div className="space-y-4 relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-secondary">
                <Icon name="eco" className="text-[15px]" />
                <span>{lang === 'bn' ? 'বাংলাদেশের খামার থেকে সরাসরি' : 'Bangladesh Farm-to-Home'}</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight text-white">
                {lang === 'bn' ? 'কৃষিকথায় স্বাগতম' : 'Welcome to KrishiKotha'}
              </h1>
              <p className="text-sm text-cream/90 leading-relaxed max-w-md">
                {lang === 'bn'
                  ? 'গুগল, ইমেইল অথবা এক ক্লিকেই অতিথি হিসেবে যোগ দিন—তাজা শাকসবজি, মৌসুমি ফল ও সাপ্তাহিক ঝুড়িতে ১৫% সাশ্রয় উপভোগ করুন।'
                  : 'Sign in with Google or Email, or jump straight into your basket as a Guest with zero signup friction.'}
              </p>
            </div>

            <div className="rounded-2xl overflow-hidden aspect-[16/9] border border-white/15 bg-black/20 relative z-10">
              <SafeImage
                src="/images/hero/bangladesh-farm-hero.jpg"
                alt="Fresh green agricultural fields in Bangladesh"
                priority
                className="w-full h-full object-cover"
              />
            </div>

            <div className="space-y-3.5 relative z-10">
              {highlights.map((item) => (
                <div key={item.titleEn} className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-white/12 text-secondary flex items-center justify-center shrink-0">
                    <Icon name={item.icon} className="text-[19px]" />
                  </div>
                  <div>
                    <p className="font-display text-sm font-bold text-white">
                      {lang === 'bn' ? item.titleBn : item.titleEn}
                    </p>
                    <p className="text-xs text-cream/80 mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Authentication Card */}
          <div className="lg:col-span-6 p-6 sm:p-10 flex flex-col justify-center bg-white">
            <div className="max-w-md w-full mx-auto space-y-6">
              <div>
                <h2 className="font-display text-2xl font-extrabold text-ink">
                  {lang === 'bn' ? 'অ্যাকাউন্ট বা অতিথি প্রবেশ' : 'Sign In or Continue as Guest'}
                </h2>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                  {lang === 'bn'
                    ? 'আপনার ঝুড়িতে থাকা পণ্য স্বয়ংক্রিয়ভাবে সংরক্ষিত থাকবে।'
                    : 'Any items already in your basket stay saved seamlessly.'}
                </p>
              </div>

              <AuthPanel onSuccess={() => navigate(redirectTarget, { replace: true })} />

              <div className="pt-2 border-t border-primary/10 text-center">
                <Link
                  to="/shop"
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  <Icon name="arrow_back" className="text-[15px]" />
                  {lang === 'bn' ? 'এখনই সব ফসল ঘুরে দেখুন' : 'Keep browsing fresh harvest without signing in'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError(err.message);
    } else {
      setMessage('Password updated! Redirecting to your account...');
      window.setTimeout(() => navigate('/account'), 1500);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
      <div className="rounded-2xl bg-white ghost-border p-6 space-y-4">
        <h1 className="font-display text-2xl font-bold text-ink">Set a New Password</h1>
        {error && (
          <p className="rounded-lg bg-error/10 p-3 text-xs text-error font-medium">{error}</p>
        )}
        {message && (
          <p className="rounded-lg bg-secondary/20 p-3 text-xs text-[#1F5032] font-medium">
            {message}
          </p>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full h-12 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
            />
          </div>
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}

export function AuthCallbackPage() {
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const finish = async () => {
      if (supabase) {
        await supabase.auth.getSession();
      }
      if (active) {
        navigate('/account', { replace: true });
      }
    };
    const timer = window.setTimeout(finish, 400);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [navigate]);

  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center space-y-3">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
      <p className="text-sm font-semibold text-ink">Completing sign-in...</p>
    </div>
  );
}

export function AccountPage() {
  const { isAuthenticated, isDemoMode, isGuest, user, signOut, openAuthModal } = useAppState();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [area, setArea] = useState('Gulshan');
  const [addressLine, setAddressLine] = useState('');

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setPhone(profile.phone || '');
      setArea(profile.area || 'Gulshan');
      setAddressLine(profile.address_line || '');
    }
  }, [profile]);

  if (isDemoMode) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Account' }]} />
        {isGuest ? (
          <div className="rounded-2xl bg-white ghost-border p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold text-ink">
                    Guest Shopper Session
                  </h1>
                  <Badge variant="secondary">Guest Active</Badge>
                </div>
                <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
                  You are browsing KrishiKotha in Demo Preview as a Guest. Your basket and wishlist are saved in this browser.
                </p>
              </div>
              <Button variant="outline" onClick={() => signOut()}>
                <Icon name="logout" className="text-[18px]" />
                Exit Guest Session
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
              <Link to="/shop" className="rounded-xl bg-cream/70 ghost-border p-4 hover:bg-cream transition-colors">
                <p className="font-display text-sm font-bold text-primary">Browse Fresh Harvest</p>
                <p className="text-xs text-on-surface-variant mt-1">Explore 24 farm-direct produce items</p>
              </Link>
              <Link to="/cart" className="rounded-xl bg-cream/70 ghost-border p-4 hover:bg-cream transition-colors">
                <p className="font-display text-sm font-bold text-primary">View Your Basket</p>
                <p className="text-xs text-on-surface-variant mt-1">Apply KRISHI100 or 15% bundle discount</p>
              </Link>
              <Link to="/checkout" className="rounded-xl bg-cream/70 ghost-border p-4 hover:bg-cream transition-colors">
                <p className="font-display text-sm font-bold text-primary">Demo Checkout</p>
                <p className="text-xs text-on-surface-variant mt-1">Test delivery slot &amp; order receipt</p>
              </Link>
            </div>
          </div>
        ) : (
          <EmptyState
            icon="person_outline"
            title="Demo Preview Account"
            subtitle="Continue immediately as a Guest to test basket & checkout flows, or connect Supabase environment keys for permanent cloud accounts and Google sign-in."
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                <Button onClick={() => openAuthModal('Continue as Guest or connect Supabase for full accounts.')}>
                  Continue as Guest / Sign In
                </Button>
                <Link to="/shop">
                  <Button variant="outline">Browse Fresh Harvest</Button>
                </Link>
              </div>
            }
          />
        )}
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          icon="person_outline"
          title="Sign in to view your account"
          subtitle="Access saved Dhaka delivery addresses, past orders, and guest upgrades."
          action={<Button onClick={() => openAuthModal()}>Sign In / Guest Access</Button>}
        />
      </div>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile.mutate({
      full_name: fullName,
      phone,
      area,
      address_line: addressLine,
    });
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Account' }]} />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">
              My KrishiKotha Account
            </h1>
            {isGuest && <Badge variant="tertiary">Guest Session</Badge>}
          </div>
          <p className="text-xs text-on-surface-variant mt-1">
            {user?.email || 'Anonymous guest shopper'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link to="/account/orders">
            <Button variant="outline">
              <Icon name="receipt_long" className="text-[18px]" />
              Order History
            </Button>
          </Link>
          <Button variant="ghost" onClick={() => signOut()}>
            <Icon name="logout" className="text-[18px]" />
            Sign Out
          </Button>
        </div>
      </div>

      {isGuest && (
        <div className="rounded-2xl bg-cream ghost-border p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2">
            <Badge variant="primary">Keep Your Orders & Basket</Badge>
            <h2 className="font-display text-xl font-bold text-ink">
              Upgrade Your Guest Account
            </h2>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Add an email & password or link Google below. Your current basket, wishlist, and any orders placed as a Guest stay attached to your account.
            </p>
          </div>
          <div className="lg:col-span-7 rounded-xl bg-white ghost-border p-5">
            <AuthPanel mode="upgrade" />
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white ghost-border p-6 max-w-2xl space-y-5">
        <h2 className="font-display text-lg font-bold text-ink">Saved Dhaka Delivery Profile</h2>

        {isLoading ? (
          <p className="text-sm text-on-surface-variant">Loading profile...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Mobile Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01712345678"
                  className="w-full h-11 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Default Dhaka Area</label>
                <select
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
                >
                  {DHAKA_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink mb-1">Street / Flat</label>
                <input
                  type="text"
                  value={addressLine}
                  onChange={(e) => setAddressLine(e.target.value)}
                  placeholder="House 14, Road 6"
                  className="w-full h-11 px-3.5 rounded-lg bg-cream/40 ghost-border text-sm"
                />
              </div>
            </div>

            <Button type="submit" loading={updateProfile.isPending}>
              Save Profile
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function OrdersPage() {
  const { isAuthenticated, isDemoMode, lang, openAuthModal } = useAppState();
  const { data: orders = [], isLoading, isError, error, refetch } = useOrders();

  if (isDemoMode || !isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <EmptyState
          icon="receipt_long"
          title="Order History"
          subtitle={
            isDemoMode
              ? 'Demo preview orders are not stored in a database. Connect Supabase to track orders.'
              : 'Sign in or continue as Guest to see your placed orders.'
          }
          action={
            !isDemoMode ? (
              <Button onClick={() => openAuthModal()}>Sign In</Button>
            ) : (
              <Link to="/shop">
                <Button>Shop Fresh Harvest</Button>
              </Link>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Account', to: '/account' },
          { label: 'Orders' },
        ]}
      />
      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink">My Orders</h1>

      {isError ? (
        <ErrorState
          message={error instanceof Error ? error.message : 'Unable to load orders.'}
          onRetry={() => refetch()}
        />
      ) : isLoading ? (
        <p className="text-sm text-on-surface-variant">Loading order history...</p>
      ) : orders.length === 0 ? (
        <EmptyState
          icon="receipt_long"
          title="No orders yet"
          subtitle="Place your first morning harvest order to track delivery status here."
          action={<Link to="/shop"><Button>Browse Produce</Button></Link>}
        />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <Link
              key={ord.id}
              to={`/account/orders/${ord.id}`}
              className="block rounded-2xl bg-white ghost-border p-5 hover:shadow-soft transition-shadow"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-bold text-ink">
                      {ord.order_number}
                    </span>
                    <Badge variant="secondary">{ord.status}</Badge>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {new Date(ord.created_at).toLocaleDateString()} • {ord.delivery_area} •{' '}
                    {ord.items.length} packs
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-lg font-extrabold text-primary tabular-nums">
                    {formatBdt(ord.total_bdt, lang)}
                  </p>
                  <span className="text-xs font-semibold text-primary">View Receipt →</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { lang } = useAppState();
  const { data: order, isLoading, isError, error } = useOrder(id);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center text-sm text-on-surface-variant">
        Loading order details...
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <ErrorState
          title="Order not found"
          message={error instanceof Error ? error.message : 'Unable to load this order.'}
        />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Orders', to: '/account/orders' },
          { label: order.order_number },
        ]}
      />

      <div className="rounded-2xl bg-white ghost-border p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-primary/10 pb-4">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-ink">
              Order {order.order_number}
            </h1>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Placed on {new Date(order.created_at).toLocaleString()}
            </p>
          </div>
          <div className="flex gap-2">
            <Badge variant="secondary">{order.status}</Badge>
            <Badge variant="tertiary">{order.payment_status}</Badge>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-cream/60 rounded-xl p-4">
          <div>
            <p className="font-bold text-ink">Deliver To</p>
            <p className="text-on-surface-variant mt-0.5">
              {order.delivery_name} ({order.delivery_phone})
            </p>
            <p className="text-on-surface-variant">
              {order.delivery_address}, {order.delivery_area}
            </p>
          </div>
          <div>
            <p className="font-bold text-ink">Slot & Payment</p>
            <p className="text-on-surface-variant mt-0.5">{order.delivery_slot}</p>
            <p className="text-on-surface-variant uppercase">Method: {order.payment_method}</p>
          </div>
        </div>

        <div className="divide-y divide-primary/10">
          {order.items.map((item) => (
            <div key={item.id} className="py-3 flex items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-cream shrink-0">
                  <SafeImage
                    src={item.image_url}
                    alt={item.product_name_en}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <p className="font-semibold text-ink">{item.product_name_en}</p>
                  <p className="text-xs text-on-surface-variant">
                    {item.quantity} × {item.variant_label}
                  </p>
                </div>
              </div>
              <span className="font-bold tabular-nums">{formatBdt(item.line_total_bdt, lang)}</span>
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
              <span>Weekly Basket Saving</span>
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
    </div>
  );
}
