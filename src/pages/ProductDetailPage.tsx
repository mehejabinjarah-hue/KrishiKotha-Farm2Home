import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState';
import {
  useAddToCart,
  useProduct,
  useToggleWishlist,
  useWishlist,
} from '../hooks/useStorefrontQueries';
import { formatBdt, formatDigits } from '../lib/format';
import { t } from '../lib/i18n';
import { ProductCard } from '../components/ProductCard';
import {
  Badge,
  Breadcrumbs,
  Button,
  ErrorState,
  Icon,
  PriceBlock,
  QuantityStepper,
  RatingStars,
  SafeImage,
} from '../components/ui';

export function ProductDetailPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const { lang, openCartDrawer } = useAppState();
  const { data: product, isLoading, isError, error, refetch } = useProduct(slug);
  const { data: wishlist = [] } = useWishlist();
  const toggleWishlist = useToggleWishlist();
  const addToCart = useAddToCart();

  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string>('');

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.default_variant.id);
      setActiveImage(product.gallery_urls[0] || product.image_url);
      setQuantity(1);
    }
  }, [product]);

  if (isLoading) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-8">
        <div className="h-4 w-56 bg-surface-container rounded" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 aspect-[4/3] rounded-2xl bg-surface-container" />
          <div className="lg:col-span-6 space-y-4">
            <div className="h-8 w-3/4 bg-surface-container rounded" />
            <div className="h-5 w-1/2 bg-surface-container rounded" />
            <div className="h-24 w-full bg-surface-container rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-12">
        <ErrorState
          title="Produce item not found"
          message={error instanceof Error ? error.message : 'Unable to load this harvest listing.'}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const activeVariant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.default_variant;
  const isSaved = wishlist.some((w) => w.product_id === product.id);
  const gallery = product.gallery_urls.length > 0 ? product.gallery_urls : [product.image_url];
  const isOutOfStock = activeVariant.stock_qty <= 0;

  const handleAdd = async () => {
    try {
      await addToCart.mutateAsync({
        variantId: activeVariant.id,
        quantity,
        snapshot: {
          variant_id: activeVariant.id,
          product_id: product.id,
          product_slug: product.slug,
          product_name_en: product.name_en,
          product_name_bn: product.name_bn,
          variant_label_en: activeVariant.label_en,
          variant_label_bn: activeVariant.label_bn,
          unit_weight_grams: activeVariant.unit_weight_grams,
          unit_price_bdt: activeVariant.price_bdt,
          compare_at_price_bdt: activeVariant.compare_at_price_bdt,
          stock_qty: activeVariant.stock_qty,
          image_url: product.image_url,
          basket_eligible: product.basket_eligible,
          farmer_name_en: product.farmer.name_en,
          origin_district: product.origin_district,
        },
      });
      openCartDrawer();
    } catch {
      // handled by mutation
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-8 space-y-14">
      <div>
        <Breadcrumbs
          items={[
            { label: lang === 'bn' ? 'হোম' : 'Home', to: '/' },
            {
              label: lang === 'bn' ? product.category_name_bn : product.category_name_en,
              to: `/category/${product.category_slug}`,
            },
            { label: lang === 'bn' ? product.name_bn : product.name_en },
          ]}
        />

        {/* Product Primary Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Left Gallery */}
          <div className="lg:col-span-6 space-y-3">
            <div className="rounded-2xl overflow-hidden bg-cream ghost-border aspect-[4/3]">
              <SafeImage
                src={activeImage || product.image_url}
                alt={`${product.name_en} (${product.name_bn})`}
                priority
                className="w-full h-full object-cover"
              />
            </div>

            {gallery.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-1">
                {gallery.map((url, idx) => (
                  <button
                    key={`${url}-${idx}`}
                    type="button"
                    onClick={() => setActiveImage(url)}
                    className={`w-20 h-16 rounded-xl overflow-hidden bg-cream border-2 shrink-0 cursor-pointer ${
                      activeImage === url ? 'border-primary' : 'border-transparent'
                    }`}
                  >
                    <SafeImage
                      src={url}
                      alt={`${product.name_en} view ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Purchase & Trace Details */}
          <div className="lg:col-span-6 space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              {product.harvested_today && (
                <Badge variant="alert">{t(lang, 'harvestedToday')}</Badge>
              )}
              {product.farming_practice === 'organic' && (
                <Badge variant="secondary">{t(lang, 'organic')}</Badge>
              )}
              <Badge variant="neutral">
                <Icon name="qr_code_2" className="text-[14px] text-primary" />
                {product.trace_id}
              </Badge>
            </div>

            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
                {lang === 'bn' ? product.name_bn : product.name_en}
              </h1>
              <p className="font-bengali text-base font-medium text-on-surface-variant mt-1">
                {lang === 'bn' ? product.name_en : product.name_bn}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs">
              <RatingStars
                rating={product.rating_avg}
                count={product.rating_count}
                lang={lang}
              />
              <span className="text-on-surface-variant">•</span>
              <Link
                to={`/farmers/${product.farmer.slug}`}
                className="font-semibold text-primary hover:underline inline-flex items-center gap-1"
              >
                <Icon name="agriculture" className="text-[16px]" />
                {lang === 'bn' ? product.farmer.name_bn : product.farmer.name_en} ({product.origin_district})
              </Link>
            </div>

            <PriceBlock
              priceBdt={activeVariant.price_bdt}
              compareAtPriceBdt={activeVariant.compare_at_price_bdt}
              unitWeightGrams={activeVariant.unit_weight_grams}
              lang={lang}
              size="lg"
            />

            <p className="text-sm text-ink/90 leading-relaxed">
              {lang === 'bn' ? product.description_bn : product.description_en}
            </p>

            {/* Pack Size / Variant Selector */}
            <div className="space-y-2 pt-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-ink">
                {lang === 'bn' ? 'প্যাক ওজন বেছে নিন' : 'Select Pack Size'}
              </label>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((variant) => {
                  const selected = variant.id === activeVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`min-h-[44px] px-4 py-2 rounded-xl text-left border transition-all cursor-pointer ${
                        selected
                          ? 'bg-primary text-white border-primary shadow-soft'
                          : 'bg-white text-ink ghost-border hover:bg-cream'
                      }`}
                    >
                      <span className="block text-xs font-bold">
                        {lang === 'bn' ? variant.label_bn : variant.label_en}
                      </span>
                      <span
                        className={`block text-[11px] tabular-nums ${
                          selected ? 'text-cream/90' : 'text-on-surface-variant'
                        }`}
                      >
                        {formatBdt(variant.price_bdt, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <QuantityStepper
                quantity={quantity}
                max={Math.min(50, activeVariant.stock_qty || 50)}
                onChange={setQuantity}
                lang={lang}
              />
              <Button
                size="lg"
                className="flex-1 min-w-[200px]"
                disabled={isOutOfStock}
                loading={addToCart.isPending}
                onClick={handleAdd}
              >
                <Icon name="add_shopping_cart" className="text-[20px]" />
                {isOutOfStock
                  ? t(lang, 'outOfStock')
                  : `${lang === 'bn' ? 'ঝুড়িতে যোগ করুন' : 'Add to Basket'} • ${formatBdt(
                      activeVariant.price_bdt * quantity,
                      lang
                    )}`}
              </Button>
              <button
                type="button"
                onClick={() => toggleWishlist.mutate({ productId: product.id, isSaved })}
                aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
                className="w-12 h-12 rounded-xl bg-white ghost-border hover:bg-cream flex items-center justify-center cursor-pointer"
              >
                <Icon
                  name="favorite"
                  className={`text-[22px] ${isSaved ? 'text-alert' : 'text-on-surface-variant'}`}
                />
              </button>
            </div>

            {/* Fair Share & Dispatch Metadata */}
            <div className="rounded-xl bg-cream/80 ghost-border p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="flex items-start gap-2.5">
                <Icon name="local_shipping" className="text-[18px] text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-ink">{product.harvest_label}</p>
                  <p className="text-on-surface-variant">
                    Dispatched via {product.origin_hub}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Icon name="handshake" className="text-[18px] text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-ink">82% Fair Share Farmer Payout</p>
                  <p className="text-on-surface-variant">Zero middlemen markups</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Farm-to-Fork Traceability Timeline + Farmer Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 rounded-2xl bg-white ghost-border p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                {lang === 'bn' ? 'ক্ষেত থেকে ঘর ট্রেসেবিলিটি লগ' : 'Farm-to-Fork Traceability Log'}
              </h2>
              <p className="text-xs text-on-surface-variant">
                Verified chain-of-custody batch {product.trace_id}
              </p>
            </div>
            <Badge variant="secondary">Lab Verified</Badge>
          </div>

          <div className="space-y-4">
            {product.trace_log.map((step, i) => (
              <div key={`${step.time}-${i}`} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center shrink-0">
                    {formatDigits(i + 1, lang)}
                  </div>
                  {i < product.trace_log.length - 1 && (
                    <div className="w-0.5 flex-1 bg-primary/20 my-1" />
                  )}
                </div>
                <div className="pb-4">
                  <p className="text-xs font-bold text-primary">{step.time}</p>
                  <h3 className="font-display text-sm font-bold text-ink mt-0.5">{step.title}</h3>
                  <p className="text-xs text-on-surface-variant">{step.location}</p>
                  <p className="text-xs text-ink/80 mt-1">{step.details}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-cream ghost-border p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-20 h-20 rounded-xl overflow-hidden bg-white ghost-border shrink-0">
              <SafeImage
                src={product.farmer.photo_url}
                fallback="/images/placeholder-farmer.svg"
                alt={product.farmer.name_en}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Verified Grower Partner
              </span>
              <h3 className="font-display text-lg font-bold text-ink">
                {lang === 'bn' ? product.farmer.name_bn : product.farmer.name_en}
              </h3>
              <p className="text-xs text-on-surface-variant">
                {product.farmer.upazila}, {product.farmer.district} • {product.farmer.years_farming} yrs farming
              </p>
            </div>
          </div>

          <p className="text-sm text-ink/85 leading-relaxed">{product.farmer.story}</p>
          <blockquote className="text-xs italic text-primary font-medium bg-white rounded-xl p-3.5 ghost-border">
            “{product.farmer.quote}”
          </blockquote>

          <Link
            to={`/farmers/${product.farmer.slug}`}
            className="text-sm font-semibold text-primary hover:underline inline-flex items-center gap-1"
          >
            View all crops from {product.farmer.name_en} →
          </Link>
        </div>
      </section>

      {/* Household Reviews */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-ink">
          {lang === 'bn' ? 'ঢাকার ক্রেতাদের মতামত' : 'Verified Dhaka Household Reviews'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {product.reviews.map((rev) => (
            <div key={rev.id} className="rounded-card bg-white ghost-border p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold text-ink">{rev.author_name}</p>
                  <p className="text-xs text-on-surface-variant">{rev.area}, Dhaka</p>
                </div>
                <RatingStars rating={rev.rating} lang={lang} />
              </div>
              <p className="text-sm text-ink/90 leading-relaxed">{rev.comment}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Related Produce */}
      {product.related.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display text-xl font-bold text-ink">
            {lang === 'bn' ? 'একই ক্যাটাগরির আরও ফসল' : 'More Fresh Harvest Picks'}
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {product.related.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}

      {/* Mobile Compact Sticky Add Bar (< 15% viewport height, tucked neatly above bottom nav) */}
      <div className="md:hidden fixed bottom-16 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-primary/10 px-4 py-2 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold text-ink truncate">
            {lang === 'bn' ? activeVariant.label_bn : activeVariant.label_en}
          </p>
          <p className="text-sm font-extrabold text-primary tabular-nums">
            {formatBdt(activeVariant.price_bdt * quantity, lang)}
          </p>
        </div>
        <Button size="sm" disabled={isOutOfStock} loading={addToCart.isPending} onClick={handleAdd}>
          <Icon name="add_shopping_cart" className="text-[16px]" />
          {isOutOfStock ? t(lang, 'outOfStock') : t(lang, 'addToBasket')}
        </Button>
      </div>
    </div>
  );
}
