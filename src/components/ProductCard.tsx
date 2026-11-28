import React from 'react';
import { Link } from 'react-router-dom';
import type { ProductSummaryDTO } from '../../shared/types';
import { useAppState } from '../hooks/useAppState';
import {
  useAddToCart,
  useCart,
  useRemoveCartItem,
  useToggleWishlist,
  useUpdateCartItem,
  useWishlist,
} from '../hooks/useStorefrontQueries';
import type { LocalCartSnapshot } from '../lib/cartUtils';
import { formatDigits } from '../lib/format';
import { t } from '../lib/i18n';
import { Badge, Button, Icon, PriceBlock, RatingStars, SafeImage } from './ui';

export function buildSnapshotFromProduct(product: ProductSummaryDTO): LocalCartSnapshot {
  const v = product.default_variant;
  return {
    variant_id: v.id,
    product_id: product.id,
    product_slug: product.slug,
    product_name_en: product.name_en,
    product_name_bn: product.name_bn,
    variant_label_en: v.label_en,
    variant_label_bn: v.label_bn,
    unit_weight_grams: v.unit_weight_grams,
    unit_price_bdt: v.price_bdt,
    compare_at_price_bdt: v.compare_at_price_bdt,
    stock_qty: v.stock_qty,
    image_url: product.image_url,
    basket_eligible: product.basket_eligible,
    farmer_name_en: product.farmer_name_en,
    origin_district: product.origin_district,
  };
}

export function ProductCard({
  product,
  priorityImage = false,
  layout = 'grid',
}: {
  product: ProductSummaryDTO;
  priorityImage?: boolean;
  layout?: 'grid' | 'list';
}) {
  const { lang } = useAppState();
  const addToCart = useAddToCart();
  const updateCartItem = useUpdateCartItem();
  const removeCartItem = useRemoveCartItem();
  const { data: cart } = useCart();
  const { data: wishlist = [] } = useWishlist();
  const toggleWishlist = useToggleWishlist();

  const isSaved = wishlist.some((w) => w.product_id === product.id);
  const v = product.default_variant;
  const cartItem = cart?.items.find((i) => i.variant_id === v.id);
  const displayName = lang === 'bn' ? product.name_bn : product.name_en;
  const secondaryName = lang === 'bn' ? product.name_en : product.name_bn;
  const farmerName = lang === 'bn' ? product.farmer_name_bn : product.farmer_name_en;
  const packLabel = lang === 'bn' ? v.label_bn : v.label_en;

  const isOutOfStock = v.stock_qty <= 0;
  const maxStock = v.stock_qty > 0 ? Math.min(50, v.stock_qty) : 0;

  const handleAdd = () => {
    addToCart.mutate({
      variantId: v.id,
      quantity: 1,
      snapshot: buildSnapshotFromProduct(product),
    });
  };

  const renderCartControl = (compact = false) => {
    if (isOutOfStock) {
      return (
        <Button size="sm" disabled className="px-3 min-h-[40px]">
          {t(lang, 'outOfStock')}
        </Button>
      );
    }

    if (cartItem) {
      return (
        <div
          className="inline-flex items-center rounded-lg bg-primary text-white shadow-soft overflow-hidden min-h-[40px]"
          aria-label={`Quantity in basket for ${product.name_en}`}
        >
          <button
            type="button"
            disabled={updateCartItem.isPending || removeCartItem.isPending}
            onClick={() => {
              if (cartItem.quantity <= 1) {
                removeCartItem.mutate(cartItem.id);
              } else {
                updateCartItem.mutate({ itemId: cartItem.id, quantity: cartItem.quantity - 1 });
              }
            }}
            aria-label={`Decrease ${product.name_en}`}
            className="w-9 h-10 flex items-center justify-center hover:bg-black/15 cursor-pointer disabled:opacity-50"
          >
            <Icon name={cartItem.quantity <= 1 ? 'delete_outline' : 'remove'} className="text-[16px]" />
          </button>
          <span className="min-w-[26px] text-center text-xs font-bold tabular-nums select-none">
            {formatDigits(cartItem.quantity, lang)}
          </span>
          <button
            type="button"
            disabled={updateCartItem.isPending || cartItem.quantity >= maxStock}
            onClick={() =>
              updateCartItem.mutate({ itemId: cartItem.id, quantity: cartItem.quantity + 1 })
            }
            aria-label={`Increase ${product.name_en}`}
            className="w-9 h-10 flex items-center justify-center hover:bg-black/15 cursor-pointer disabled:opacity-50"
          >
            <Icon name="add" className="text-[16px]" />
          </button>
        </div>
      );
    }

    return (
      <Button
        size="sm"
        loading={addToCart.isPending}
        onClick={handleAdd}
        className={compact ? 'px-3 min-h-[40px]' : ''}
      >
        {!compact && <Icon name="add_shopping_cart" className="text-[16px]" />}
        {t(lang, 'addToBasket')}
      </Button>
    );
  };

  if (layout === 'list') {
    return (
      <article className="rounded-card bg-white ghost-border p-3.5 sm:p-4 flex gap-4 items-center transition-all duration-150 hover:shadow-soft hover:border-primary/30">
        <Link
          to={`/product/${product.slug}`}
          className="relative w-28 sm:w-36 aspect-[4/3] rounded-xl overflow-hidden bg-cream shrink-0"
        >
          <SafeImage
            src={product.image_url}
            alt={`${product.name_en} (${product.name_bn}) from ${product.origin_district}`}
            priority={priorityImage}
            className="w-full h-full object-cover"
          />
        </Link>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {product.harvested_today ? (
              <Badge variant="alert">{t(lang, 'harvestedToday')}</Badge>
            ) : product.farming_practice === 'organic' ? (
              <Badge variant="secondary">{t(lang, 'organic')}</Badge>
            ) : null}
            <span className="text-xs text-on-surface-variant truncate">
              {farmerName} • {product.origin_district}
            </span>
          </div>
          <Link to={`/product/${product.slug}`} className="block group">
            <h3 className="font-display text-base font-semibold text-ink group-hover:text-primary truncate">
              {displayName}
            </h3>
            <p className="font-bengali text-xs text-on-surface-variant truncate">{secondaryName}</p>
          </Link>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            <PriceBlock
              priceBdt={v.price_bdt}
              compareAtPriceBdt={v.compare_at_price_bdt}
              unitWeightGrams={v.unit_weight_grams}
              lang={lang}
            />
            <RatingStars rating={product.rating_avg} count={product.rating_count} lang={lang} />
          </div>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <button
            type="button"
            onClick={() => toggleWishlist.mutate({ productId: product.id, isSaved })}
            aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
            className="w-10 h-10 rounded-full hover:bg-cream flex items-center justify-center text-ink cursor-pointer"
          >
            <Icon
              name="favorite"
              className={`text-[20px] ${isSaved ? 'text-alert' : 'text-outline'}`}
            />
          </button>
          {renderCartControl(false)}
        </div>
      </article>
    );
  }

  return (
    <article className="group rounded-card bg-white ghost-border overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft hover:border-primary/30">
      <div className="relative aspect-[4/3] bg-cream overflow-hidden">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          <SafeImage
            src={product.image_url}
            alt={`${product.name_en} (${product.name_bn}) grown in ${product.origin_district}`}
            priority={priorityImage}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Single restrained badge per card */}
        <div className="absolute top-2.5 left-2.5 pointer-events-none">
          {product.harvested_today ? (
            <Badge variant="alert">{t(lang, 'harvestedToday')}</Badge>
          ) : product.farming_practice === 'organic' ? (
            <Badge variant="secondary">{t(lang, 'organic')}</Badge>
          ) : product.is_featured ? (
            <Badge variant="tertiary">{t(lang, 'featured')}</Badge>
          ) : null}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist.mutate({ productId: product.id, isSaved })}
          aria-label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-2 right-2 w-10 h-10 rounded-full bg-white/95 hover:bg-white shadow-sm flex items-center justify-center transition-colors cursor-pointer"
        >
          <Icon
            name="favorite"
            className={`text-[19px] ${isSaved ? 'text-alert' : 'text-on-surface-variant'}`}
          />
        </button>
      </div>

      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
        <div>
          <p className="text-[11px] font-medium text-on-surface-variant truncate mb-0.5">
            {farmerName} • {product.origin_district}
          </p>
          <Link to={`/product/${product.slug}`} className="block">
            <h3 className="font-display text-sm sm:text-[15px] font-semibold text-ink group-hover:text-primary line-clamp-1">
              {displayName}
            </h3>
            <p className="font-bengali text-xs text-on-surface-variant line-clamp-1 mt-0.5">
              {secondaryName}
            </p>
          </Link>
          <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-on-surface-variant">
            <span className="truncate">{packLabel}</span>
            <RatingStars rating={product.rating_avg} lang={lang} />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-primary/10">
          <PriceBlock
            priceBdt={v.price_bdt}
            compareAtPriceBdt={v.compare_at_price_bdt}
            lang={lang}
            size="sm"
          />
          {renderCartControl(true)}
        </div>
      </div>
    </article>
  );
}
