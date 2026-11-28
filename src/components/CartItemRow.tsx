import React from 'react';
import { Link } from 'react-router-dom';
import type { CartItemDTO } from '../../shared/types';
import { useAppState } from '../hooks/useAppState';
import { useRemoveCartItem, useUpdateCartItem } from '../hooks/useStorefrontQueries';
import { formatBdt, formatDigits } from '../lib/format';
import { Icon, QuantityStepper, SafeImage } from './ui';

export function CartItemRow({
  item,
  compact = false,
}: {
  item: CartItemDTO;
  compact?: boolean;
}) {
  const { lang } = useAppState();
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();

  const title = lang === 'bn' ? item.product_name_bn : item.product_name_en;
  const subTitle = lang === 'bn' ? item.product_name_en : item.product_name_bn;
  const packLabel = lang === 'bn' ? item.variant_label_bn : item.variant_label_en;
  const maxQty = item.stock_qty > 0 ? Math.min(50, item.stock_qty) : item.quantity;
  const isBusy = updateItem.isPending || removeItem.isPending;

  return (
    <div className="flex gap-3.5 py-4 border-b border-primary/10 last:border-b-0">
      <Link
        to={`/product/${item.product_slug}`}
        className="w-16 h-16 sm:w-18 sm:h-18 rounded-xl overflow-hidden bg-cream shrink-0 ghost-border"
      >
        <SafeImage
          src={item.image_url}
          alt={item.product_name_en}
          className="w-full h-full object-cover"
        />
      </Link>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/product/${item.product_slug}`}
              className="font-display text-sm font-semibold text-ink hover:text-primary block truncate"
            >
              {title}
            </Link>
            <p className="font-bengali text-xs text-on-surface-variant truncate">{subTitle}</p>
            <p className="text-xs text-on-surface-variant mt-0.5 tabular-nums">
              {packLabel} • {formatBdt(item.unit_price_bdt, lang)} / {lang === 'bn' ? 'প্যাক' : 'pack'}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => removeItem.mutate(item.id)}
            aria-label={`Remove ${item.product_name_en}`}
            className="w-9 h-9 rounded-full hover:bg-cream flex items-center justify-center text-outline hover:text-error shrink-0 cursor-pointer disabled:opacity-40"
          >
            <Icon name="delete_outline" className="text-[18px]" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-3 mt-2.5">
          <QuantityStepper
            quantity={item.quantity}
            min={0}
            max={maxQty}
            disabled={isBusy}
            lang={lang}
            onChange={(nextQty) => {
              if (nextQty <= 0) {
                removeItem.mutate(item.id);
              } else {
                updateItem.mutate({ itemId: item.id, quantity: nextQty });
              }
            }}
          />
          <div className="text-right">
            <span className="text-sm font-bold text-primary tabular-nums">
              {formatBdt(item.line_total_bdt, lang)}
            </span>
            {!compact && item.stock_qty <= 0 && (
              <p className="text-[11px] font-medium text-error">
                {lang === 'bn' ? 'স্টক শেষ' : 'Out of stock'}
              </p>
            )}
            {!compact && item.stock_qty > 0 && item.stock_qty <= 5 && (
              <p className="text-[11px] font-medium text-alert">
                {lang === 'bn'
                  ? `মাত্র ${formatDigits(item.stock_qty, lang)}টি বাকি`
                  : `Only ${item.stock_qty} left`}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
