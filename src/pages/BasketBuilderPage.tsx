import React, { useMemo, useState } from 'react';
import { useAppState } from '../hooks/useAppState';
import { useAddBatchToCart, useProducts } from '../hooks/useStorefrontQueries';
import { buildSnapshotFromProduct } from '../components/ProductCard';
import { formatBdt, formatDigits } from '../lib/format';
import {
  Badge,
  Breadcrumbs,
  Button,
  Icon,
  SafeImage,
  SkeletonCard,
} from '../components/ui';

export function BasketBuilderPage() {
  const { lang, openCartDrawer } = useAppState();
  const { data, isLoading } = useProducts({ pageSize: 24, sort: 'popular' });
  const addBatchToCart = useAddBatchToCart();

  // Map of variantId -> quantity
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);

  const eligibleProducts = useMemo(
    () => (data?.items ?? []).filter((p) => p.basket_eligible),
    [data]
  );

  const summary = useMemo(() => {
    let subtotal = 0;
    let distinctCount = 0;
    let totalUnits = 0;

    for (const p of eligibleProducts) {
      const qty = selected[p.default_variant.id] ?? 0;
      if (qty > 0) {
        distinctCount += 1;
        totalUnits += qty;
        subtotal += p.default_variant.price_bdt * qty;
      }
    }

    const discount = distinctCount >= 4 ? Math.round(subtotal * 0.15) : 0;
    return {
      subtotal,
      distinctCount,
      totalUnits,
      discount,
      finalTotal: subtotal - discount,
      unlocked: distinctCount >= 4,
    };
  }, [eligibleProducts, selected]);

  const adjustQty = (variantId: string, delta: number) => {
    setSelected((prev) => {
      const nextQty = Math.max(0, Math.min(10, (prev[variantId] ?? 0) + delta));
      const copy = { ...prev };
      if (nextQty === 0) delete copy[variantId];
      else copy[variantId] = nextQty;
      return copy;
    });
  };

  const handleAddBasket = async () => {
    const entries = Object.entries(selected)
      .filter(([, qty]) => qty > 0)
      .map(([variantId, quantity]) => {
        const prod = eligibleProducts.find((p) => p.default_variant.id === variantId);
        return {
          variantId,
          quantity,
          snapshot: prod ? buildSnapshotFromProduct(prod) : undefined,
        };
      });
    if (entries.length === 0) return;

    setSubmitting(true);
    try {
      await addBatchToCart.mutateAsync(entries);
      setSelected({});
      openCartDrawer();
    } catch {
      // handled in mutation
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <Breadcrumbs
          items={[
            { label: lang === 'bn' ? 'হোম' : 'Home', to: '/' },
            { label: lang === 'bn' ? 'সাপ্তাহিক ঝুড়ি সাজান' : 'Weekly Basket Builder' },
          ]}
        />
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <Badge variant="primary" className="mb-2">
              {lang === 'bn' ? '৪+ পণ্যে ১৫% সাশ্রয়' : 'Automatic 15% Bundle Saving'}
            </Badge>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-ink tracking-tight">
              {lang === 'bn' ? 'আপনার সাপ্তাহিক তাজা ঝুড়ি সাজান' : 'Build Your Own Weekly Basket'}
            </h1>
            <p className="text-sm text-on-surface-variant mt-1">
              {lang === 'bn'
                ? 'কমপক্ষে ৪টি আলাদা তাজা পণ্য বেছে নিলেই আপনার ঝুড়িতে স্বয়ংক্রিয়ভাবে ১৫% ডিসকাউন্ট যুক্ত হবে।'
                : 'Select at least 4 different farm staples below to unlock 15% savings automatically when added to your cart.'}
            </p>
          </div>
        </div>
      </div>

      {/* Progress Sticky Summary Strip */}
      <div className="rounded-2xl bg-cream ghost-border p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="font-display text-base font-bold text-ink tabular-nums">
              {formatDigits(summary.distinctCount, lang)} / {formatDigits(4, lang)}{' '}
              {lang === 'bn' ? 'ভিন্ন পণ্য নির্বাচিত' : 'distinct items selected'}
            </span>
            {summary.unlocked ? (
              <Badge variant="secondary">15% Saving Unlocked!</Badge>
            ) : (
              <Badge variant="tertiary">
                Add {4 - summary.distinctCount} more for 15% off
              </Badge>
            )}
          </div>
          <p className="text-xs text-on-surface-variant tabular-nums">
            Subtotal: {formatBdt(summary.subtotal, lang)}
            {summary.discount > 0 && ` • Saving: -${formatBdt(summary.discount, lang)}`} • Basket Total:{' '}
            <strong className="text-primary">{formatBdt(summary.finalTotal, lang)}</strong>
          </p>
        </div>
        <Button
          size="lg"
          disabled={summary.totalUnits === 0}
          loading={submitting}
          onClick={handleAddBasket}
        >
          <Icon name="shopping_basket" className="text-[18px]" />
          {lang === 'bn' ? 'পুরো ঝুড়ি কার্টে যোগ করুন' : 'Add Custom Basket to Cart'}
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {eligibleProducts.map((p) => {
            const v = p.default_variant;
            const qty = selected[v.id] ?? 0;
            return (
              <div
                key={p.id}
                className={`rounded-card bg-white p-3.5 flex items-center gap-3.5 transition-all ${
                  qty > 0 ? 'border-2 border-primary shadow-soft' : 'ghost-border'
                }`}
              >
                <div className="w-20 h-20 rounded-xl overflow-hidden bg-cream shrink-0">
                  <SafeImage
                    src={p.image_url}
                    alt={p.name_en}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[11px] font-medium text-on-surface-variant truncate">
                    {p.origin_district}
                  </p>
                  <h3 className="font-display text-sm font-bold text-ink truncate">
                    {lang === 'bn' ? p.name_bn : p.name_en}
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    {lang === 'bn' ? v.label_bn : v.label_en}
                  </p>
                  <p className="text-sm font-bold text-primary tabular-nums mt-1">
                    {formatBdt(v.price_bdt, lang)}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {qty > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => adjustQty(v.id, -1)}
                        aria-label={`Remove one ${p.name_en}`}
                        className="w-9 h-9 rounded-lg bg-cream text-ink font-bold flex items-center justify-center cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-6 text-center text-sm font-bold tabular-nums">
                        {formatDigits(qty, lang)}
                      </span>
                      <button
                        type="button"
                        onClick={() => adjustQty(v.id, 1)}
                        aria-label={`Add one ${p.name_en}`}
                        className="w-9 h-9 rounded-lg bg-primary text-white font-bold flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </>
                  ) : (
                    <Button size="sm" variant="outline" onClick={() => adjustQty(v.id, 1)}>
                      Add
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
