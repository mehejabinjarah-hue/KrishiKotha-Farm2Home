# KrishiKotha (কৃষিকথা) — Farm-to-Home Bangladesh Produce Marketplace

A complete bilingual (**English & বাংলা**) fresh farm produce marketplace connecting verified Bangladeshi growers in Bogura, Rajshahi, Pabna, Manikganj, and Dinajpur directly with households across Dhaka.

Built with **React 19 + TypeScript + Vite + Tailwind CSS**, deployed cleanly on **Vercel** (static SPA + single serverless `/api/[...path].ts` catch-all) and **Supabase** (PostgreSQL + Row-Level Security + Google / Email / Anonymous Guest Auth).

---

## 1. What You Have Built
- **43 authentic Bangladeshi agricultural products** across 10 harvest categories with multiple pack weight variants, stock tracking, bilingual titles, and Farm-to-Fork Traceability logs.
- **5 partner grower profiles** with district stories, verified badges, and linked crops.
- **Automatic Weekly Basket Saving (15% off)** when 4+ distinct basket-eligible products are in the cart, plus coupon support (`KRISHI100` for ৳100 off on ৳799+ orders) and free Dhaka delivery at ৳799+.
- **Guest-first authentication**: Customers can tap **Continue as Guest** (`signInAnonymously()`), sign in with **Google** or **Email/Password**, and upgrade a Guest session without losing their cart or orders.
- **Demo Preview Mode**: Runs safely out of the box with representative sample data if Supabase keys are not yet configured, showing a clear top banner (`DEMO PREVIEW`).
- **Demonstration Checkout**: Records complete server-priced orders transactionally in PostgreSQL (`payment_status = 'demo_not_charged'`), with an explicit notice that no real payment is collected.

---

## 2. Accounts You Need (All Free Tier)
1. **GitHub account** (to store your code): https://github.com
2. **Supabase account** (database + user sign-in): https://supabase.com
3. **Vercel account** (live website hosting): https://vercel.com

---

## 3. Supabase Setup (Click-by-Click)
1. Sign in to https://supabase.com and click **New Project**.
2. Choose a project name (e.g., `krishikotha`), pick a strong database password, select the **Singapore (`ap-southeast-1`)** region (fastest for Bangladesh), and click **Create new project**. Wait ~2 minutes until provisioning finishes.
3. In the left sidebar, click **Project Settings** (gear icon) → **API**.
4. Copy these two values (keep this tab open):
   - **Project URL** (looks like `https://abcdefghijkl.supabase.co`)
   - **`anon` `public` key** (long string starting with `eyJ...`)
   > ⚠️ **Never** copy or use the `service_role` key in this app.

---

## 4. Create the Database Tables & Seed Data
1. In your Supabase project sidebar, click **SQL Editor** → **+ New query**.
2. Open `supabase/01_schema.sql` from this repository, copy the entire file, paste it into the SQL Editor, and click **Run** (or press `Ctrl+Enter` / `Cmd+Enter`). Confirm it says **Success**.
3. Open a new query tab, copy all of `supabase/02_rls_policies.sql`, paste, and click **Run**.
4. Open a new query tab, copy all of `supabase/03_seed.sql`, paste, and click **Run**.
5. Click **Table Editor** in the left sidebar — you should now see `categories` (10 rows), `farmers` (5 rows), `products` (43 rows), `product_variants`, `product_reviews`, and `coupons` (`KRISHI100`).

*(If you ever want to wipe all tables and start over, run `supabase/99_reset_optional.sql` followed by `01`, `02`, and `03` again.)*

---

## 5. Enable Sign-In Methods in Supabase
### A. Anonymous Guest Sign-Ins (Recommended — lets shoppers check out in 1 tap)
1. In Supabase, go to **Authentication** → **Providers** (or **Sign In / Providers**).
2. Scroll to **Anonymous Sign-Ins** and toggle it **ON**, then click **Save**.

### B. Email / Password
- Enabled by default under **Authentication** → **Providers** → **Email**.
- For faster testing, you may optionally turn OFF *Confirm email* while testing locally, or keep it ON for production.

### C. Google Sign-In (Optional)
1. Go to **Authentication** → **Providers** → **Google** and follow Supabase's link to create a Google Cloud OAuth Client ID & Secret.
2. In **Authentication** → **URL Configuration**:
   - Set **Site URL** to your Vercel URL (e.g., `https://your-app.vercel.app`).
   - Under **Redirect URLs**, add:
     - `http://localhost:3000/auth/callback`
     - `https://your-app.vercel.app/auth/callback`
     - `https://your-app.vercel.app/reset-password`

---

## 6. Run Locally on Your Computer (Optional)
Requires Node.js 20+.
```bash
npm install
cp .env.example .env.local
```
Open `.env.local` and paste your Supabase **Project URL** and **`anon` key** into `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`.

Start the app on port 3000:
```bash
npm run dev
```
Open http://localhost:3000 in your browser.

---

## 7. Deploy Live to Vercel
1. Push this folder to a new GitHub repository (`git init`, `git add .`, `git commit -m "Initial commit"`, push to GitHub).
2. Log in to https://vercel.com and click **Add New…** → **Project**.
3. Import your GitHub repository. Vercel detects **Vite** automatically (`npm run build` → `dist`).
4. Expand **Environment Variables** and add these 5 keys:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase `anon` public key
   - `SUPABASE_URL` = your Supabase Project URL
   - `SUPABASE_ANON_KEY` = your Supabase `anon` public key
   - `APP_URL` = your Vercel production URL (you can set this right after the first deploy and click **Redeploy**)
5. Click **Deploy**. Your site and `/api/*` endpoints will go live in ~60 seconds.

---

## 8. How to Change a Product or Farmer Picture Later
Every product and farmer image currently lives in `/public/images/` (documented in `docs/IMAGE_MANIFEST.md`). To swap an image without touching code:
1. In Supabase, open **Storage** → click **New bucket** → name it `produce-images` and check **Public bucket**.
2. Upload your new real photo (e.g. `my-new-tomato.jpg`) and click **Get URL** to copy its public link.
3. Open **Table Editor** → `products` (or `farmers`), double-click the `image_url` (or `photo_url`) cell, paste the new URL, and press Enter.

---

## 9. Verifying Your Setup
- Visit `https://your-app.vercel.app/api/health` — should show `"dbConnected": true, "mode": "supabase"`.
- Run automated unit tests & image verification locally:
  ```bash
  npm run typecheck
  npm run test
  npm run check:images
  npm run build
  ```
- With the server running and `.env.local` configured, run the live API smoke test:
  ```bash
  BASE_URL=http://localhost:3000 npm run smoke
  ```

---

## 10. Troubleshooting
| Symptom | Likely Cause | Fix |
|---|---|---|
| Top yellow banner says **DEMO PREVIEW** | `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` missing | Add the 4 Supabase env vars in `.env.local` (or Vercel) and redeploy |
| "Continue as Guest" fails | Anonymous Sign-Ins disabled | Enable **Anonymous Sign-Ins** in Supabase → Auth → Providers |
| Google login redirects to wrong site | Site URL / Redirect URLs not updated | Add `/auth/callback` under Supabase → Auth → URL Configuration |
| `401 Unauthorized` on cart/orders | User not signed in yet | Tap **Continue as Guest** or **Sign In** |
| Empty catalog after connecting DB | Seed SQL not executed yet | Run `01_schema.sql`, `02_rls_policies.sql`, and `03_seed.sql` in Supabase SQL Editor |

---

## 11. Main Buttons → API Endpoints
| User Action | Endpoint |
|---|---|
| Browse / Filter / Search Harvest | `GET /api/products`, `GET /api/categories` |
| Inspect Product & Trace Log | `GET /api/products/:slug` |
| View Farmer Story & Crops | `GET /api/farmers`, `GET /api/farmers/:slug` |
| Add / Update / Remove Cart Item | `POST /api/cart/items`, `PATCH /api/cart/items/:id`, `DELETE /api/cart/items/:id` |
| Apply / Remove Coupon (`KRISHI100`) | `POST /api/cart/coupon`, `DELETE /api/cart/coupon` |
| Save / Remove Wishlist Heart | `POST /api/wishlist`, `DELETE /api/wishlist/:productId` |
| Place Demonstration Order | `POST /api/orders` (invokes Postgres `place_order` RPC) |
| Save Delivery Profile | `PATCH /api/me` |
| Submit Contact / Seller / Community Form | `POST /api/inquiries` |

---

## 12. Sample Data Disclaimer
Partner farmer names, field quotes, regional dispatch logs, and household reviews seeded in `supabase/03_seed.sql` and `src/demo/sampleData.ts` are illustrative marketplace samples representing real Bangladeshi agricultural districts. All product photographs were sourced from Wikimedia Commons under open Creative Commons / Public Domain licenses; see `docs/IMAGE_MANIFEST.md` for per-item attributions.
