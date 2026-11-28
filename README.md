# Cambo PC Build

A Cambodia-focused PC hardware storefront and custom PC builder, built with
Next.js, React, TypeScript, and Tailwind CSS.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Included

- Responsive storefront with product search and category filters.
- USD prices with KHR estimates using the default rate of 4,100៛ per USD.
- Shopping cart persisted in browser local storage.
- Guest checkout creates pending order requests and displays the store KHQR
  for manual payment verification.
- Interactive PC builder with CPU socket, memory type, case fit, GPU clearance,
  and PSU wattage checks.
- Shareable build URL and optional $20 assembly line item.
- Model-specific Pinterest product photos that link back to their source pins.
- 100 additional Pinterest-backed products across all eight product categories,
  with category filters and incremental loading.
- Animated storefront details with reduced-motion accessibility support.
- Supabase-backed admin tools for products, categories, customers, orders,
  payment records, and store settings.

## Routes

- `/` — storefront.
- `/pc-builder` — custom PC configurator.
- `/register` — customer registration.
- `/login` — sign in.
- `/account` — signed-in customer profile.
- `/admin` — dashboard restricted to manually promoted admins.

## Configure accounts with Supabase

1. Create a Supabase project and open its **Project Settings → API** page.
2. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL`. For local
   development, the site URL is `http://localhost:3000`. Never put a Supabase
   secret/service-role key in the browser or commit it to the project.
3. In the Supabase SQL Editor, run the contents of `supabase/schema.sql`. If you
   already ran the earlier accounts-only schema, run this updated file again.
   It safely extends the schema with customer, catalog, order, payment-record,
   and settings tables plus row-level security. Public signup always creates a
   `customer` profile. To enable guest checkout, run `supabase/checkout.sql`
   after the main schema; it adds a validated order-creation function without
   granting guests direct table access.
4. In Supabase **Authentication → URL Configuration**, add
   `http://localhost:3000/auth/confirm` to the allowed redirect URLs. Add your
   production callback URL when deploying.
5. Restart the development server and register through `/register`. If email
   confirmation is enabled, confirm the email before signing in.
6. To create the first admin, register and confirm the account. Then run this
   in the Supabase SQL Editor, replacing the email with the trusted account:

   ```sql
   update public.profiles
   set role = 'admin'
   where id = (
     select id from auth.users where email = 'admin@example.com'
   );
   ```

   Public signup cannot set or update roles. After the first admin is created,
   admins can manage customer names and roles in the panel's **Customers**
   section. The admin page and every write action verify the signed-in admin
   server-side; Supabase row-level security also protects the tables.
7. Open `/admin`, go to **Products**, and select **Import sample catalog** to
   import the existing 110 sample products. The import adds missing products
   only and does not overwrite existing catalog edits.

The admin panel can create/edit/hide products, adjust stock and compatibility
specs, create/rename/hide categories, view and update customers, record manual
orders, update order status, record/update payment statuses, and edit store
contact, currency-conversion, and delivery-estimate settings. The customer,
order, and payment lists show the latest 100 records.

Payments are **manual records**: no payment provider is connected and KHQR
payments are not automatically verified. Guest checkout creates a pending
order request and displays the store's static KHQR; staff must verify the
payment and confirm stock before fulfilling it. Pending requests do not reserve
inventory. Admins can also manually record cash, bank-transfer, or KHQR
payments. The site does not collect card data.

Without Supabase environment values, the storefront and PC builder use the
sample catalog and account/admin pages show setup instructions. Once configured,
managed catalog and store-setting changes appear in the storefront and builder.

Product photos are loaded from Pinterest's image CDN. Keep the required reuse
permission for each pin and retain the source links when publishing the site.
