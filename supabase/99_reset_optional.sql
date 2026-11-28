-- ============================================================================
-- KrishiKotha (কৃষিকথা) — 99_reset_optional.sql
-- WARNING: DESTRUCTIVE! Drops all KrishiKotha tables, sequences, and triggers
-- in public schema. Use ONLY if you want a completely fresh start before
-- re-running 01_schema.sql, 02_rls_policies.sql, and 03_seed.sql.
-- ============================================================================

drop trigger if exists on_auth_user_created on auth.users;
drop trigger if exists on_auth_user_updated on auth.users;

drop function if exists public.place_order(text, text, text, text, text, text, text, text);
drop function if exists public.validate_coupon_for_user(text);
drop function if exists public.handle_user_upgrade();
drop function if exists public.handle_new_user();
drop function if exists public.set_updated_at();

drop table if exists public.inquiries cascade;
drop table if exists public.order_items cascade;
drop table if exists public.orders cascade;
drop table if exists public.coupons cascade;
drop table if exists public.wishlist_items cascade;
drop table if exists public.cart_items cascade;
drop table if exists public.carts cascade;
drop table if exists public.product_reviews cascade;
drop table if exists public.product_variants cascade;
drop table if exists public.products cascade;
drop table if exists public.farmers cascade;
drop table if exists public.categories cascade;
drop table if exists public.profiles cascade;

drop sequence if exists public.order_number_seq;
