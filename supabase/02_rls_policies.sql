-- ============================================================================
-- KrishiKotha (কৃষিকথা) — 02_rls_policies.sql
-- Row Level Security policies and least-privilege grants for anon & authenticated.
-- Run this second in the Supabase SQL Editor.
-- ============================================================================

-- 1. Enable RLS on every table
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.farmers enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_reviews enable row level security;
alter table public.carts enable row level security;
alter table public.cart_items enable row level security;
alter table public.wishlist_items enable row level security;
alter table public.coupons enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.inquiries enable row level security;

-- 2. Base schema & table privileges
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant usage on schema public to anon, authenticated;

-- Public catalogue read grants
grant select on public.categories, public.farmers, public.products, public.product_variants, public.product_reviews to anon, authenticated;

-- Inquiry submission grant (insert-only; no select)
grant insert on public.inquiries to anon, authenticated;

-- Authenticated (registered + anonymous guest) user grants
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.carts, public.cart_items, public.wishlist_items to authenticated;
grant select on public.orders, public.order_items to authenticated;

-- Function execution grants
grant execute on function public.validate_coupon_for_user(text) to authenticated;
grant execute on function public.place_order(text, text, text, text, text, text, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Catalogue Policies (public read-only for active items)
-- ----------------------------------------------------------------------------

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
  on public.categories for select
  to anon, authenticated
  using (true);
-- Allows anyone (visitors and signed-in users) to read the 10 produce categories.

drop policy if exists "farmers_public_read" on public.farmers;
create policy "farmers_public_read"
  on public.farmers for select
  to anon, authenticated
  using (true);
-- Allows anyone to read partner farmer profiles and stories.

drop policy if exists "products_public_read_active" on public.products;
create policy "products_public_read_active"
  on public.products for select
  to anon, authenticated
  using (is_active = true);
-- Allows anyone to view active produce listings; inactive products stay hidden.

drop policy if exists "variants_public_read_active" on public.product_variants;
create policy "variants_public_read_active"
  on public.product_variants for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_variants.product_id and p.is_active = true
    )
  );
-- Allows anyone to read pack sizes and prices only for active products.

drop policy if exists "reviews_public_read" on public.product_reviews;
create policy "reviews_public_read"
  on public.product_reviews for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_reviews.product_id and p.is_active = true
    )
  );
-- Allows anyone to read verified household reviews on active products.

-- ----------------------------------------------------------------------------
-- 4. Profiles Policies (strictly own row)
-- ----------------------------------------------------------------------------

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (id = auth.uid());
-- Users (including guests) can only read their own profile row.

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = auth.uid());
-- Allows authenticated users to create their own profile row if needed on upsert.

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());
-- Users can only update their own profile row; deletion is blocked.

-- ----------------------------------------------------------------------------
-- 5. Carts & Cart Items Policies (strictly own cart)
-- ----------------------------------------------------------------------------

drop policy if exists "carts_select_own" on public.carts;
create policy "carts_select_own"
  on public.carts for select
  to authenticated
  using (user_id = auth.uid());
-- Users can read only their own cart.

drop policy if exists "carts_insert_own" on public.carts;
create policy "carts_insert_own"
  on public.carts for insert
  to authenticated
  with check (user_id = auth.uid());
-- Users can create a cart only for their own auth.uid().

drop policy if exists "carts_update_own" on public.carts;
create policy "carts_update_own"
  on public.carts for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
-- Users can update only their own cart (e.g., coupon_code).

drop policy if exists "carts_delete_own" on public.carts;
create policy "carts_delete_own"
  on public.carts for delete
  to authenticated
  using (user_id = auth.uid());
-- Users can delete only their own cart.

drop policy if exists "cart_items_manage_own" on public.cart_items;
create policy "cart_items_manage_own"
  on public.cart_items for all
  to authenticated
  using (
    exists (
      select 1 from public.carts c
      where c.id = cart_items.cart_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.carts c
      where c.id = cart_items.cart_id and c.user_id = auth.uid()
    )
  );
-- Users can view, add, update, and remove items only inside their own cart.

-- ----------------------------------------------------------------------------
-- 6. Wishlist Policies (strictly own wishlist)
-- ----------------------------------------------------------------------------

drop policy if exists "wishlist_manage_own" on public.wishlist_items;
create policy "wishlist_manage_own"
  on public.wishlist_items for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
-- Users can read, add, and remove only their own saved wishlist products.

-- ----------------------------------------------------------------------------
-- 7. Orders & Order Items Policies (read own only; created via place_order RPC)
-- ----------------------------------------------------------------------------

drop policy if exists "orders_select_own" on public.orders;
create policy "orders_select_own"
  on public.orders for select
  to authenticated
  using (user_id = auth.uid());
-- Users can view only their own orders. Direct insert/update/delete is denied;
-- orders are created exclusively through the place_order() database function.

drop policy if exists "order_items_select_own" on public.order_items;
create policy "order_items_select_own"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );
-- Users can view line items only for orders they own.

-- ----------------------------------------------------------------------------
-- 8. Coupons Policy (no direct client access)
-- ----------------------------------------------------------------------------
-- Coupons has RLS enabled with zero policies for anon/authenticated, so clients
-- cannot list coupons directly. Validation runs via validate_coupon_for_user().

-- ----------------------------------------------------------------------------
-- 9. Inquiries Policy (public insert-only, no read)
-- ----------------------------------------------------------------------------

drop policy if exists "inquiries_insert_anyone" on public.inquiries;
create policy "inquiries_insert_anyone"
  on public.inquiries for insert
  to anon, authenticated
  with check (
    user_id is null or user_id = auth.uid()
  );
-- Visitors and signed-in users can submit contact/seller/community inquiries,
-- and cannot spoof another user's user_id or read anyone else's submissions.

-- ----------------------------------------------------------------------------
-- 10. Verification Query (optional check — confirms RLS is enabled everywhere)
-- ----------------------------------------------------------------------------
-- select tablename, rowsecurity from pg_tables where schemaname = 'public' order by tablename;
