/**
 * End-to-End Live Supabase + API Smoke Test
 *
 * Usage:
 *   BASE_URL=http://localhost:3000 npm run smoke
 *
 * Requires:
 *   - Running dev/Vercel server serving /api/*
 *   - Configured Supabase URL + Anon Key in .env.local or environment
 *   - Supabase SQL files (01_schema.sql, 02_rls_policies.sql, 03_seed.sql) already executed
 *   - Anonymous Sign-Ins enabled in Supabase Authentication -> Providers
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

const BASE_URL = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) {
    throw new Error(`Assertion failed: ${msg}`);
  }
}

async function apiJson(path: string, init: RequestInit = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const body = await res.json();
  return { status: res.status, body };
}

async function main() {
  console.log(`Running smoke test against ${BASE_URL}...`);

  // 1. Health check
  const health = await apiJson('/api/health');
  assert(health.status === 200 && health.body.ok, 'GET /api/health should succeed');
  console.log('1. /api/health:', health.body.data);

  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.log('⚠️ SUPABASE_URL / SUPABASE_ANON_KEY missing — skipping live DB auth & order checks.');
    return;
  }

  // 2. Public catalog
  const cats = await apiJson('/api/categories');
  assert(cats.status === 200 && cats.body.data.length >= 10, 'Should return >= 10 categories');

  const prods = await apiJson('/api/products?pageSize=12');
  assert(prods.status === 200 && prods.body.data.items.length > 0, 'Should return seeded products');
  const firstProduct = prods.body.data.items[0];
  console.log(`2. Catalog verified (${prods.body.data.total} total products).`);

  // 3. Unauthenticated protection check
  const unauthCart = await apiJson('/api/cart');
  assert(unauthCart.status === 401, 'Unauthenticated GET /api/cart must return 401');
  console.log('3. Unauthenticated protection verified (401).');

  // 4. Guest user A sign-in + cart + wishlist + profile + order
  const clientA = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const guestA = await clientA.auth.signInAnonymously();
  assert(!guestA.error && guestA.data.session?.access_token, `Guest sign-in failed: ${guestA.error?.message}`);
  const tokenA = guestA.data.session.access_token;

  const authHeadersA = { Authorization: `Bearer ${tokenA}` };

  const added = await apiJson('/api/cart/items', {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({ variantId: firstProduct.default_variant.id, quantity: 2 }),
  });
  assert(added.status === 200 && added.body.data.item_count === 2, 'Add to cart failed');

  const wish = await apiJson('/api/wishlist', {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({ productId: firstProduct.id }),
  });
  assert(wish.status === 200 && wish.body.data.length >= 1, 'Wishlist add failed');

  // 5. Cross-user isolation check (Guest B cannot access Guest A's order)
  const orderRes = await apiJson('/api/orders', {
    method: 'POST',
    headers: authHeadersA,
    body: JSON.stringify({
      delivery_name: 'Smoke Test Buyer',
      delivery_phone: '01712345678',
      delivery_address: 'House 1, Road 1, Gulshan',
      delivery_area: 'Gulshan',
      delivery_slot: 'Morning Harvest (10:00 AM – 1:00 PM)',
      payment_method: 'cod',
      idempotency_key: `smoke-${Date.now()}`,
    }),
  });
  assert(orderRes.status === 201 && orderRes.body.data.id, 'Order placement failed');
  const orderId = orderRes.body.data.id;

  const clientB = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const guestB = await clientB.auth.signInAnonymously();
  assert(!guestB.error && guestB.data.session?.access_token, 'Guest B sign-in failed');
  const crossAccess = await apiJson(`/api/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${guestB.data.session.access_token}` },
  });
  assert(crossAccess.status === 404 || crossAccess.status === 403, 'Cross-user order access must be denied');
  console.log('4-5. Cart, wishlist, transactional order, and RLS cross-user isolation verified.');

  // 6. Inquiry submission
  const inq = await apiJson('/api/inquiries', {
    method: 'POST',
    body: JSON.stringify({
      type: 'contact',
      name: 'Smoke Tester',
      phone: '01712345678',
      email: 'smoke@example.com',
      message: 'Automated smoke test inquiry message.',
    }),
  });
  assert(inq.status === 201, 'Inquiry submission failed');
  console.log('6. Public inquiry submission verified.');
  console.log('✅ All smoke test checks passed!');
}

main().catch((err) => {
  console.error('❌ Smoke test failed:', err);
  process.exit(1);
});
