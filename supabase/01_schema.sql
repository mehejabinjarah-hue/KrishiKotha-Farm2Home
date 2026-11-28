-- ============================================================================
-- KrishiKotha (কৃষিকথা) — 01_schema.sql
-- Idempotent PostgreSQL schema, indexes, triggers, and transactional functions.
-- Run this first in the Supabase SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- Sequence for human-readable Dhaka-date order numbers (KK-YYYYMMDD-####)
create sequence if not exists public.order_number_seq start 1001;

-- ----------------------------------------------------------------------------
-- 1. Helper Trigger Function: set_updated_at()
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Tables
-- ----------------------------------------------------------------------------

-- User profiles (synced from auth.users; supports registered + anonymous guests)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  address_line text not null default '',
  area text not null default 'Gulshan',
  city text not null default 'Dhaka',
  postal_code text not null default '',
  preferred_language text not null default 'en' check (preferred_language in ('en', 'bn')),
  is_guest boolean not null default false,
  avatar_url text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Categories (10 seeded Bangladeshi farm categories)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_bn text not null,
  icon text not null,
  sort_order int not null default 0,
  image_url text not null default '/images/placeholder-product.svg',
  created_at timestamptz not null default now()
);

-- Partner Farmers
create table if not exists public.farmers (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_en text not null,
  name_bn text not null,
  district text not null,
  upazila text not null,
  specialty text not null,
  years_farming int not null default 1 check (years_farming >= 0),
  acres numeric(5,2) not null default 1.0 check (acres > 0),
  story text not null,
  quote text not null,
  photo_url text not null default '/images/placeholder-farmer.svg',
  is_verified boolean not null default true,
  created_at timestamptz not null default now()
);

-- Products (agricultural produce; prices live in product_variants)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  category_id uuid not null references public.categories(id) on delete restrict,
  farmer_id uuid not null references public.farmers(id) on delete restrict,
  name_en text not null,
  name_bn text not null,
  description_en text not null,
  description_bn text not null,
  image_url text not null default '/images/placeholder-product.svg',
  gallery_urls text[] not null default '{}',
  origin_district text not null,
  origin_hub text not null,
  harvest_time timestamptz not null default now(),
  harvested_today boolean not null default false,
  harvest_label text not null,
  farming_practice text not null check (
    farming_practice in ('organic', 'pesticide_free', 'gap_certified', 'conventional_verified')
  ),
  badges text[] not null default '{}',
  trace_id text not null,
  trace_log jsonb not null default '[]'::jsonb,
  rating_avg numeric(2,1) not null default 4.8 check (rating_avg >= 0 and rating_avg <= 5),
  rating_count int not null default 0 check (rating_count >= 0),
  popularity_score int not null default 50,
  is_featured boolean not null default false,
  basket_eligible boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Generic Product Variants (pack sizes / bottles / pieces)
create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  sku text not null unique,
  label_en text not null,
  label_bn text not null,
  unit_weight_grams int not null check (unit_weight_grams > 0),
  price_bdt int not null check (price_bdt > 0),
  compare_at_price_bdt int null check (compare_at_price_bdt is null or compare_at_price_bdt >= price_bdt),
  stock_qty int not null default 0 check (stock_qty >= 0),
  is_default boolean not null default false,
  sort_order int not null default 0
);

-- Household Reviews (read-only seeded reviews)
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  author_name text not null,
  area text not null,
  rating int not null check (rating between 1 and 5),
  comment text not null,
  created_at timestamptz not null default now()
);

-- Shopping Carts (one per user; no prices stored here)
create table if not exists public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  coupon_code text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_carts_updated_at on public.carts;
create trigger trg_carts_updated_at
  before update on public.carts
  for each row execute function public.set_updated_at();

-- Cart Items
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  quantity int not null check (quantity between 1 and 50),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);

drop trigger if exists trg_cart_items_updated_at on public.cart_items;
create trigger trg_cart_items_updated_at
  before update on public.cart_items
  for each row execute function public.set_updated_at();

-- Wishlist Items
create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, product_id)
);

-- Coupons (validated server-side / inside place_order)
create table if not exists public.coupons (
  code text primary key,
  description text not null,
  discount_type text not null check (discount_type in ('flat', 'percent')),
  discount_value int not null check (discount_value > 0),
  min_subtotal_bdt int not null default 0 check (min_subtotal_bdt >= 0),
  is_active boolean not null default true,
  expires_at timestamptz null
);

-- Orders (demonstration orders only; totals computed in Postgres)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  user_id uuid not null references auth.users(id) on delete restrict,
  idempotency_key text null,
  status text not null default 'placed' check (status in ('placed', 'confirmed', 'dispatched', 'delivered', 'cancelled')),
  payment_method text not null check (payment_method in ('cod', 'bkash', 'nagad', 'card')),
  payment_status text not null default 'demo_not_charged',
  subtotal_bdt int not null check (subtotal_bdt >= 0),
  basket_discount_bdt int not null default 0 check (basket_discount_bdt >= 0),
  coupon_code text null,
  coupon_discount_bdt int not null default 0 check (coupon_discount_bdt >= 0),
  delivery_fee_bdt int not null default 0 check (delivery_fee_bdt >= 0),
  total_bdt int not null check (total_bdt >= 0),
  delivery_name text not null,
  delivery_phone text not null,
  delivery_address text not null,
  delivery_area text not null,
  delivery_slot text not null,
  notes text null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);

-- Order Line Items (immutable snapshots at purchase time)
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete restrict,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  product_name_en text not null,
  product_name_bn text not null,
  variant_label text not null,
  unit_price_bdt int not null check (unit_price_bdt >= 0),
  quantity int not null check (quantity > 0),
  line_total_bdt int not null check (line_total_bdt >= 0),
  image_url text not null
);

-- Inquiries (Contact, Become a Seller, Community Bulk Buying)
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('contact', 'seller', 'community_building')),
  name text not null,
  email text null,
  phone text not null,
  message text not null,
  extra jsonb not null default '{}'::jsonb,
  user_id uuid null references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 3. Indexes for Foreign Keys, Lookups, Search & Order History
-- ----------------------------------------------------------------------------
create index if not exists idx_categories_sort on public.categories(sort_order);
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_farmer on public.products(farmer_id);
create index if not exists idx_products_active_featured on public.products(is_active, is_featured);
create index if not exists idx_products_district on public.products(origin_district);
create index if not exists idx_products_practice on public.products(farming_practice);
create index if not exists idx_products_name_trgm on public.products using gin (name_en gin_trgm_ops);
create index if not exists idx_products_bn_trgm on public.products using gin (name_bn gin_trgm_ops);
create index if not exists idx_variants_product on public.product_variants(product_id, sort_order);
create index if not exists idx_reviews_product on public.product_reviews(product_id, created_at desc);
create index if not exists idx_cart_items_cart on public.cart_items(cart_id);
create index if not exists idx_wishlist_user on public.wishlist_items(user_id, created_at desc);
create index if not exists idx_orders_user_created on public.orders(user_id, created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);

-- ----------------------------------------------------------------------------
-- 4. Auth Trigger: handle_new_user() + Guest Upgrade Sync
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_avatar text;
  v_is_guest boolean;
begin
  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  );
  v_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture',
    ''
  );
  v_is_guest := coalesce(new.is_anonymous, false);

  insert into public.profiles (id, full_name, avatar_url, is_guest)
  values (new.id, v_name, v_avatar, v_is_guest)
  on conflict (id) do update
    set full_name = case when profiles.full_name = '' then excluded.full_name else profiles.full_name end,
        avatar_url = case when profiles.avatar_url = '' then excluded.avatar_url else profiles.avatar_url end,
        is_guest = excluded.is_guest;

  insert into public.carts (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_user_upgrade()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set is_guest = coalesce(new.is_anonymous, false),
      full_name = case
        when full_name = '' then coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
        else full_name
      end,
      avatar_url = case
        when avatar_url = '' then coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', '')
        else avatar_url
      end,
      updated_at = now()
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of is_anonymous, email, raw_user_meta_data on auth.users
  for each row execute function public.handle_user_upgrade();

-- ----------------------------------------------------------------------------
-- 5. Coupon Validation RPC (keeps coupons table private from direct client read)
-- ----------------------------------------------------------------------------
create or replace function public.validate_coupon_for_user(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_coupon public.coupons%rowtype;
begin
  if auth.uid() is null then
    raise exception 'AUTHENTICATION_REQUIRED: Please sign in first';
  end if;

  select * into v_coupon
  from public.coupons
  where upper(code) = upper(trim(p_code))
    and is_active = true
    and (expires_at is null or expires_at > now());

  if not found then
    return jsonb_build_object('valid', false, 'reason', 'Coupon code is invalid or expired.');
  end if;

  return jsonb_build_object(
    'valid', true,
    'code', v_coupon.code,
    'description', v_coupon.description,
    'discount_type', v_coupon.discount_type,
    'discount_value', v_coupon.discount_value,
    'min_subtotal_bdt', v_coupon.min_subtotal_bdt
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Transactional Order Placement Function: place_order(...)
--    Single source of truth for order totals, stock checks, and cart clearing.
--    Mirrors server/pricing.ts exactly.
-- ----------------------------------------------------------------------------
create or replace function public.place_order(
  p_delivery_name text,
  p_delivery_phone text,
  p_delivery_address text,
  p_delivery_area text,
  p_delivery_slot text,
  p_payment_method text,
  p_notes text default null,
  p_idempotency_key text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_cart public.carts%rowtype;
  v_existing_order_id uuid;
  v_item record;
  v_subtotal int := 0;
  v_eligible_subtotal int := 0;
  v_eligible_products uuid[] := '{}';
  v_eligible_distinct_count int := 0;
  v_basket_discount int := 0;
  v_after_basket int := 0;
  v_coupon public.coupons%rowtype;
  v_coupon_discount int := 0;
  v_applied_coupon text := null;
  v_after_discounts int := 0;
  v_delivery_fee int := 0;
  v_total int := 0;
  v_order_id uuid;
  v_order_number text;
  v_item_count int := 0;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'AUTHENTICATION_REQUIRED: You must sign in before placing an order.';
  end if;

  if p_payment_method not in ('cod', 'bkash', 'nagad', 'card') then
    raise exception 'INVALID_PAYMENT_METHOD: Unsupported demonstration payment method.';
  end if;

  if nullif(trim(p_idempotency_key), '') is not null then
    select id into v_existing_order_id
    from public.orders
    where user_id = v_user_id and idempotency_key = trim(p_idempotency_key);
    if found then
      return v_existing_order_id;
    end if;
  end if;

  select * into v_cart
  from public.carts
  where user_id = v_user_id
  for update;

  if not found then
    raise exception 'EMPTY_CART: Your basket is empty.';
  end if;

  -- Lock cart items and variant stock rows in consistent order to prevent deadlocks
  for v_item in
    select
      ci.id as cart_item_id,
      ci.quantity,
      pv.id as variant_id,
      pv.product_id,
      pv.label_en,
      pv.price_bdt,
      pv.stock_qty,
      p.name_en,
      p.name_bn,
      p.image_url,
      p.basket_eligible,
      p.is_active
    from public.cart_items ci
    join public.product_variants pv on pv.id = ci.variant_id
    join public.products p on p.id = pv.product_id
    where ci.cart_id = v_cart.id
    order by pv.id
    for update of pv
  loop
    v_item_count := v_item_count + 1;

    if not v_item.is_active then
      raise exception 'PRODUCT_UNAVAILABLE: % is no longer available.', v_item.name_en;
    end if;

    if v_item.stock_qty < v_item.quantity then
      raise exception 'INSUFFICIENT_STOCK: Only % left of % (%).',
        v_item.stock_qty, v_item.name_en, v_item.label_en;
    end if;

    v_subtotal := v_subtotal + (v_item.price_bdt * v_item.quantity);

    if v_item.basket_eligible then
      v_eligible_subtotal := v_eligible_subtotal + (v_item.price_bdt * v_item.quantity);
      if not (v_item.product_id = any(v_eligible_products)) then
        v_eligible_products := array_append(v_eligible_products, v_item.product_id);
      end if;
    end if;
  end loop;

  if v_item_count = 0 then
    raise exception 'EMPTY_CART: Your basket is empty.';
  end if;

  v_eligible_distinct_count := coalesce(array_length(v_eligible_products, 1), 0);
  if v_eligible_distinct_count >= 4 then
    v_basket_discount := round(v_eligible_subtotal * 0.15)::int;
  end if;

  v_after_basket := greatest(0, v_subtotal - v_basket_discount);

  if v_cart.coupon_code is not null and trim(v_cart.coupon_code) <> '' then
    select * into v_coupon
    from public.coupons
    where upper(code) = upper(trim(v_cart.coupon_code))
      and is_active = true
      and (expires_at is null or expires_at > now());

    if found and v_subtotal >= v_coupon.min_subtotal_bdt then
      v_applied_coupon := v_coupon.code;
      if v_coupon.discount_type = 'flat' then
        v_coupon_discount := least(v_coupon.discount_value, v_after_basket);
      else
        v_coupon_discount := least(round(v_after_basket * v_coupon.discount_value / 100.0)::int, v_after_basket);
      end if;
    end if;
  end if;

  v_after_discounts := greatest(0, v_after_basket - v_coupon_discount);

  if v_after_discounts >= 799 then
    v_delivery_fee := 0;
  else
    v_delivery_fee := 60;
  end if;

  v_total := greatest(0, v_after_discounts + v_delivery_fee);

  v_order_number := 'KK-' || to_char(now() at time zone 'Asia/Dhaka', 'YYYYMMDD') || '-' ||
    lpad(nextval('public.order_number_seq')::text, 4, '0');

  insert into public.orders (
    order_number,
    user_id,
    idempotency_key,
    status,
    payment_method,
    payment_status,
    subtotal_bdt,
    basket_discount_bdt,
    coupon_code,
    coupon_discount_bdt,
    delivery_fee_bdt,
    total_bdt,
    delivery_name,
    delivery_phone,
    delivery_address,
    delivery_area,
    delivery_slot,
    notes
  ) values (
    v_order_number,
    v_user_id,
    nullif(trim(p_idempotency_key), ''),
    'placed',
    p_payment_method,
    'demo_not_charged',
    v_subtotal,
    v_basket_discount,
    v_applied_coupon,
    v_coupon_discount,
    v_delivery_fee,
    v_total,
    trim(p_delivery_name),
    trim(p_delivery_phone),
    trim(p_delivery_address),
    trim(p_delivery_area),
    trim(p_delivery_slot),
    nullif(trim(coalesce(p_notes, '')), '')
  )
  returning id into v_order_id;

  -- Insert order line snapshots and decrement stock
  for v_item in
    select
      ci.quantity,
      pv.id as variant_id,
      pv.product_id,
      pv.label_en,
      pv.price_bdt,
      p.name_en,
      p.name_bn,
      p.image_url
    from public.cart_items ci
    join public.product_variants pv on pv.id = ci.variant_id
    join public.products p on p.id = pv.product_id
    where ci.cart_id = v_cart.id
  loop
    insert into public.order_items (
      order_id,
      product_id,
      variant_id,
      product_name_en,
      product_name_bn,
      variant_label,
      unit_price_bdt,
      quantity,
      line_total_bdt,
      image_url
    ) values (
      v_order_id,
      v_item.product_id,
      v_item.variant_id,
      v_item.name_en,
      v_item.name_bn,
      v_item.label_en,
      v_item.price_bdt,
      v_item.quantity,
      v_item.price_bdt * v_item.quantity,
      v_item.image_url
    );

    update public.product_variants
    set stock_qty = stock_qty - v_item.quantity
    where id = v_item.variant_id;
  end loop;

  -- Clear cart items and applied coupon
  delete from public.cart_items where cart_id = v_cart.id;
  update public.carts set coupon_code = null, updated_at = now() where id = v_cart.id;

  return v_order_id;
end;
$$;
