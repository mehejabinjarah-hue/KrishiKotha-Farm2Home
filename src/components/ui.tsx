import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Language } from '../../shared/types';
import { formatBdt, formatDigits } from '../lib/format';
import { t } from '../lib/i18n';
import { useAppState } from '../hooks/useAppState';

export function Icon({
  name,
  className = '',
  label,
}: {
  name: string;
  className?: string;
  label?: string;
}) {
  return (
    <span
      className={`material-symbols-outlined select-none ${className}`}
      aria-hidden={label ? undefined : true}
      aria-label={label}
    >
      {name}
    </span>
  );
}

export function SafeImage({
  src,
  alt,
  fallback = '/images/placeholder-product.svg',
  className = '',
  priority = false,
}: {
  src: string;
  alt: string;
  fallback?: string;
  className?: string;
  priority?: boolean;
}) {
  const [currentSrc, setCurrentSrc] = useState(src || fallback);

  React.useEffect(() => {
    setCurrentSrc(src || fallback);
  }, [src, fallback]);

  return (
    <img
      src={currentSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => {
        if (currentSrc !== fallback) {
          setCurrentSrc(fallback);
        }
      }}
      className={className}
    />
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'quickAdd';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}) {
  const base =
    'inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer active:scale-[0.98]';

  const sizes = {
    sm: 'min-h-[40px] px-3.5 py-2 text-xs rounded-lg',
    md: 'min-h-[44px] px-5 py-2.5 text-sm rounded-lg',
    lg: 'min-h-[48px] px-6 py-3 text-base rounded-lg',
  };

  const variants: Record<ButtonVariant, string> = {
    primary: 'bg-primary text-white hover:bg-[#1d4b2f] shadow-soft',
    secondary: 'bg-cream text-primary hover:bg-[#ebe6d5] ghost-border',
    outline: 'bg-white text-primary hover:bg-cream ghost-border',
    ghost: 'bg-transparent text-ink hover:bg-cream/80',
    quickAdd:
      'w-11 h-11 min-h-[44px] rounded-full bg-primary text-white hover:bg-[#1d4b2f] shadow-soft p-0',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`${base} ${variant === 'quickAdd' ? '' : sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}

type BadgeVariant = 'alert' | 'secondary' | 'tertiary' | 'primary' | 'neutral';

export function Badge({
  children,
  variant = 'neutral',
  className = '',
}: {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}) {
  const styles: Record<BadgeVariant, string> = {
    alert: 'bg-alert text-white',
    secondary: 'bg-secondary/20 text-[#1F5032] border border-secondary/40',
    tertiary: 'bg-tertiary/20 text-[#6F480B] border border-tertiary/40',
    primary: 'bg-primary text-white',
    neutral: 'bg-cream text-ink border border-primary/15',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold leading-4 whitespace-nowrap shrink-0 ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function QuantityStepper({
  quantity,
  onChange,
  min = 1,
  max = 50,
  disabled = false,
  lang = 'en',
}: {
  quantity: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  lang?: Language;
}) {
  return (
    <div className="inline-flex items-center rounded-lg bg-white ghost-border overflow-hidden">
      <button
        type="button"
        disabled={disabled || quantity <= min}
        onClick={() => onChange(Math.max(min, quantity - 1))}
        aria-label="Decrease quantity"
        className="w-11 h-11 flex items-center justify-center text-ink hover:bg-cream disabled:opacity-40 cursor-pointer"
      >
        <Icon name="remove" className="text-[18px]" />
      </button>
      <span className="w-9 text-center text-sm font-semibold tabular-nums select-none">
        {formatDigits(quantity, lang)}
      </span>
      <button
        type="button"
        disabled={disabled || quantity >= max}
        onClick={() => onChange(Math.min(max, quantity + 1))}
        aria-label="Increase quantity"
        className="w-11 h-11 flex items-center justify-center text-ink hover:bg-cream disabled:opacity-40 cursor-pointer"
      >
        <Icon name="add" className="text-[18px]" />
      </button>
    </div>
  );
}

export function RatingStars({
  rating,
  count,
  lang = 'en',
}: {
  rating: number;
  count?: number;
  lang?: Language;
}) {
  return (
    <div className="inline-flex items-center gap-1 text-xs font-medium text-ink">
      <Icon name="star" className="text-[15px] text-tertiary" />
      <span className="tabular-nums font-semibold">{formatDigits(rating.toFixed(1), lang)}</span>
      {count !== undefined && (
        <span className="text-on-surface-variant tabular-nums">
          ({formatDigits(count, lang)})
        </span>
      )}
    </div>
  );
}

export function PriceBlock({
  priceBdt,
  compareAtPriceBdt,
  unitWeightGrams,
  lang = 'en',
  size = 'md',
}: {
  priceBdt: number;
  compareAtPriceBdt?: number | null;
  unitWeightGrams?: number;
  lang?: Language;
  size?: 'sm' | 'md' | 'lg';
}) {
  const pricePerKg =
    unitWeightGrams && unitWeightGrams > 0
      ? Math.round((priceBdt / unitWeightGrams) * 1000)
      : null;

  const sizeClass =
    size === 'lg'
      ? 'text-2xl font-bold'
      : size === 'sm'
      ? 'text-sm font-bold'
      : 'text-base font-bold';

  return (
    <div className="flex flex-wrap items-baseline gap-2">
      <span className={`${sizeClass} text-primary tabular-nums`}>
        {formatBdt(priceBdt, lang)}
      </span>
      {compareAtPriceBdt && compareAtPriceBdt > priceBdt && (
        <span className="text-xs text-outline line-through tabular-nums">
          {formatBdt(compareAtPriceBdt, lang)}
        </span>
      )}
      {pricePerKg && size !== 'sm' && (
        <span className="text-[11px] text-on-surface-variant tabular-nums">
          ({formatBdt(pricePerKg, lang)}/{lang === 'bn' ? 'কেজি' : 'kg'})
        </span>
      )}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  actionTo,
  rightSlot,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  actionTo?: string;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
      <div>
        <h2 className="font-display text-2xl sm:text-[26px] font-bold text-ink tracking-tight text-balance">
          {title}
        </h2>
        {subtitle && (
          <p className="font-bengali text-sm font-medium text-on-surface-variant mt-1">
            {subtitle}
          </p>
        )}
      </div>
      <div className="flex items-center gap-3">
        {rightSlot}
        {actionLabel && actionTo && (
          <Link
            to={actionTo}
            className="text-sm font-semibold text-primary hover:underline whitespace-nowrap shrink-0 min-h-[44px] inline-flex items-center"
          >
            {actionLabel}
          </Link>
        )}
      </div>
    </div>
  );
}

export function Breadcrumbs({
  items,
}: {
  items: Array<{ label: string; to?: string }>;
}) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-on-surface-variant mb-5">
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          {idx > 0 && <span aria-hidden="true">›</span>}
          {item.to ? (
            <Link to={item.to} className="hover:text-primary transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="font-semibold text-ink">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-card bg-white ghost-border overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-surface-container" />
      <div className="p-3.5 space-y-2.5">
        <div className="h-3 w-1/2 rounded bg-surface-container-high" />
        <div className="h-4 w-4/5 rounded bg-surface-container-high" />
        <div className="h-3 w-2/3 rounded bg-surface-container" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-5 w-16 rounded bg-surface-container-high" />
          <div className="h-9 w-20 rounded-lg bg-surface-container-high" />
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon = 'eco',
  title,
  subtitle,
  action,
}: {
  icon?: string;
  title: string;
  subtitle: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-card bg-cream/70 ghost-border px-6 py-12 text-center max-w-lg mx-auto">
      <div className="w-14 h-14 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4">
        <Icon name={icon} className="text-[28px]" />
      </div>
      <h3 className="font-display text-lg font-semibold text-ink mb-1.5">{title}</h3>
      <p className="text-sm text-on-surface-variant mb-5">{subtitle}</p>
      {action}
    </div>
  );
}

export function ErrorState({
  title = 'Could not load this section',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="rounded-card bg-error/5 border border-error/25 px-6 py-8 text-center max-w-lg mx-auto">
      <Icon name="error_outline" className="text-[28px] text-error mb-2" />
      <h3 className="font-display text-base font-semibold text-ink mb-1">{title}</h3>
      <p className="text-sm text-on-surface-variant mb-4">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <Icon name="refresh" className="text-[16px]" />
          Try Again
        </Button>
      )}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full ${maxWidth} rounded-modal bg-white shadow-soft-lg overflow-hidden max-h-[90vh] flex flex-col`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-primary/10">
          <h3 className="font-display text-lg font-bold text-ink">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-10 h-10 rounded-full hover:bg-cream flex items-center justify-center text-ink cursor-pointer"
          >
            <Icon name="close" />
          </button>
        </div>
        <div className="p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export function ToastContainer() {
  const { toasts, dismissToast } = useAppState();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto pointer-events-none"
    >
      {toasts.map((toast) => {
        const bg =
          toast.variant === 'error'
            ? 'bg-error text-white'
            : toast.variant === 'info'
            ? 'bg-ink text-white'
            : 'bg-primary text-white';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-medium shadow-soft-lg ${bg}`}
          >
            <div className="flex items-center gap-2">
              <Icon
                name={
                  toast.variant === 'error'
                    ? 'error'
                    : toast.variant === 'info'
                    ? 'info'
                    : 'check_circle'
                }
                className="text-[18px]"
              />
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="opacity-80 hover:opacity-100 cursor-pointer"
            >
              <Icon name="close" className="text-[16px]" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function DemoBanner() {
  const { isDemoMode, lang } = useAppState();
  if (!isDemoMode) return null;

  return (
    <div className="bg-tertiary/20 border-b border-tertiary/40 text-ink px-4 py-2 text-xs font-medium text-center">
      <div className="max-w-[1280px] mx-auto flex items-center justify-center gap-2">
        <Icon name="science" className="text-[16px] text-[#7c4d00] shrink-0" />
        <span>{t(lang, 'demoBanner')}</span>
      </div>
    </div>
  );
}

export function LanguageToggle({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useAppState();
  return (
    <div
      className="inline-flex items-center rounded-lg bg-cream p-0.5 ghost-border shrink-0"
      role="group"
      aria-label="Language switch"
    >
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
          lang === 'en' ? 'bg-primary text-white' : 'text-ink hover:text-primary'
        }`}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => setLang('bn')}
        className={`px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap font-bengali ${
          lang === 'bn' ? 'bg-primary text-white' : 'text-ink hover:text-primary'
        }`}
      >
        {compact ? 'বাং' : 'বাংলা'}
      </button>
    </div>
  );
}
