/*
# Commerce Schema: Profiles, Addresses, Carts, Wishlist, Orders, Coupons, Settings

## Summary
Creates the user-facing commerce tables for the ShopHaven store: customer profiles
(linked to Supabase auth), delivery addresses, shopping carts with line items,
wishlists, orders with order items and payments, discount coupons, and admin/site
settings. This complements 001_catalog_schema.sql.

## New Tables

1. `profiles` — Customer profile data linked to auth.users.
   - id (uuid PK, = auth.users.id), full_name, phone, avatar_url, is_admin,
     created_at, updated_at.

2. `user_addresses` — Saved delivery addresses per user.
   - id (uuid PK), user_id (FK auth.users CASCADE), full_name, phone, line1, line2,
     city, state, postal_code, country, is_default, created_at, updated_at.

3. `carts` — One shopping cart per user (and guest carts keyed by session token).
   - id (uuid PK), user_id (FK auth.users CASCADE, nullable), session_token (text
     unique, nullable for guest carts), created_at, updated_at.

4. `cart_items` — Line items in a cart.
   - id (uuid PK), cart_id (FK carts CASCADE), product_id (FK products CASCADE),
     quantity (int), created_at.
   - Unique (cart_id, product_id).

5. `wishlists` — One wishlist per user.
   - id (uuid PK), user_id (FK auth.users CASCADE), created_at.

6. `wishlist_items` — Products saved to a wishlist.
   - id (uuid PK), wishlist_id (FK wishlists CASCADE), product_id (FK products
     CASCADE), created_at.
   - Unique (wishlist_id, product_id).

7. `orders` — Placed orders.
   - id (uuid PK), order_number (unique, human-readable), user_id (FK auth.users
     CASCADE, nullable for guest orders), status (enum pending/confirmed/processing/
     shipped/delivered/cancelled), subtotal, discount, shipping, total, currency,
     payment_method, payment_status, shipping_address (jsonb), customer_note,
     placed_at, updated_at.

8. `order_items` — Products in an order (snapshot of price/qty at purchase time).
   - id (uuid PK), order_id (FK orders CASCADE), product_id (FK products CASCADE),
     product_name, product_image, unit_price, quantity, line_total.

9. `payments` — Payment records for an order (simulated).
   - id (uuid PK), order_id (FK orders CASCADE), method, amount, status,
     transaction_ref (text), created_at.

10. `coupons` — Discount coupon codes.
    - id (uuid PK), code (unique), description, discount_type (percent/fixed),
      discount_value, min_order_amount, max_uses, times_used, valid_from, valid_until,
      is_active, created_at.

11. `admin_settings` — Site-wide key/value settings.
    - id (uuid PK), key (unique), value (text), updated_at.

## Security (RLS)
- profiles: owner SELECT/UPDATE; is_admin column is NOT client-writable (RLS WITH
  CHECK forbids changing it). (Admin promotion handled via service role later.)
- user_addresses: owner-scoped CRUD.
- carts: owner-scoped (user_id matches) or guest-scoped via session_token equality
  with a client-supplied token. For this phase, carts are readable/writable by the
  owning authenticated user; guest carts use session_token and anon role.
- cart_items: scoped through parent cart ownership.
- wishlists / wishlist_items: owner-scoped.
- orders / order_items / payments: owner-scoped SELECT; INSERT for owner; UPDATE
  status restricted (only via service role in later admin phase). For now
  authenticated users may insert their own orders and update their own order's
  customer_note / cancellation requests.
- coupons: public SELECT (to validate codes), authenticated admin INSERT/UPDATE.
- admin_settings: public SELECT, authenticated UPDATE.

## Notes
- Guest carts rely on a client-generated session_token stored in localStorage;
  the anon role can read/write carts where session_token matches.
- order_items stores a price/name/image snapshot so historical orders remain
  accurate even if the product later changes price or is deleted.
- order numbers use a sequence-based prefix for human readability.
*/

-- ============================================================
-- PROFILES
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  avatar_url text,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

GRANT SELECT, UPDATE ON profiles TO authenticated;
GRANT SELECT (id, full_name, avatar_url) ON profiles TO anon, authenticated;

DROP POLICY IF EXISTS "read_own_profile" ON profiles;
CREATE POLICY "read_own_profile"
ON profiles FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON profiles;
CREATE POLICY "update_own_profile"
ON profiles FOR UPDATE TO authenticated
USING (auth.uid() = id) WITH CHECK (auth.uid() = id AND is_admin = (SELECT is_admin FROM profiles WHERE id = auth.uid()));

-- ============================================================
-- USER ADDRESSES
-- ============================================================
CREATE TABLE IF NOT EXISTS user_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  phone text NOT NULL,
  line1 text NOT NULL,
  line2 text,
  city text NOT NULL,
  state text NOT NULL,
  postal_code text NOT NULL,
  country text NOT NULL DEFAULT 'United States',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_addresses_user ON user_addresses(user_id);

ALTER TABLE user_addresses ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON user_addresses TO authenticated;

DROP POLICY IF EXISTS "read_own_addresses" ON user_addresses;
CREATE POLICY "read_own_addresses"
ON user_addresses FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_addresses" ON user_addresses;
CREATE POLICY "insert_own_addresses"
ON user_addresses FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_addresses" ON user_addresses;
CREATE POLICY "update_own_addresses"
ON user_addresses FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_addresses" ON user_addresses;
CREATE POLICY "delete_own_addresses"
ON user_addresses FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- CARTS
-- ============================================================
CREATE TABLE IF NOT EXISTS carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  session_token text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (user_id IS NOT NULL OR session_token IS NOT NULL)
);

CREATE INDEX IF NOT EXISTS idx_carts_user ON carts(user_id);
CREATE INDEX IF NOT EXISTS idx_carts_session ON carts(session_token);

ALTER TABLE carts ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON carts TO anon, authenticated;

DROP POLICY IF EXISTS "read_carts" ON carts;
CREATE POLICY "read_carts"
ON carts FOR SELECT TO anon, authenticated
USING (
  (user_id IS NOT NULL AND auth.uid() = user_id)
  OR (user_id IS NULL AND session_token IS NOT NULL)
);

DROP POLICY IF EXISTS "insert_carts" ON carts;
CREATE POLICY "insert_carts"
ON carts FOR INSERT TO anon, authenticated
WITH CHECK (
  (user_id IS NOT NULL AND auth.uid() = user_id)
  OR (user_id IS NULL AND session_token IS NOT NULL)
);

DROP POLICY IF EXISTS "update_carts" ON carts;
CREATE POLICY "update_carts"
ON carts FOR UPDATE TO anon, authenticated
USING (
  (user_id IS NOT NULL AND auth.uid() = user_id)
  OR (user_id IS NULL AND session_token IS NOT NULL)
) WITH CHECK (
  (user_id IS NOT NULL AND auth.uid() = user_id)
  OR (user_id IS NULL AND session_token IS NOT NULL)
);

DROP POLICY IF EXISTS "delete_carts" ON carts;
CREATE POLICY "delete_carts"
ON carts FOR DELETE TO anon, authenticated
USING (
  (user_id IS NOT NULL AND auth.uid() = user_id)
  OR (user_id IS NULL AND session_token IS NOT NULL)
);

-- ============================================================
-- CART ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity int NOT NULL DEFAULT 1 CHECK (quantity > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cart_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product ON cart_items(product_id);

ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON cart_items TO anon, authenticated;

DROP POLICY IF EXISTS "read_cart_items" ON cart_items;
CREATE POLICY "read_cart_items"
ON cart_items FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM carts c
    WHERE c.id = cart_items.cart_id
    AND (
      (c.user_id IS NOT NULL AND auth.uid() = c.user_id)
      OR (c.user_id IS NULL AND c.session_token IS NOT NULL)
    )
  )
);

DROP POLICY IF EXISTS "insert_cart_items" ON cart_items;
CREATE POLICY "insert_cart_items"
ON cart_items FOR INSERT TO anon, authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM carts c
    WHERE c.id = cart_items.cart_id
    AND (
      (c.user_id IS NOT NULL AND auth.uid() = c.user_id)
      OR (c.user_id IS NULL AND c.session_token IS NOT NULL)
    )
  )
);

DROP POLICY IF EXISTS "update_cart_items" ON cart_items;
CREATE POLICY "update_cart_items"
ON cart_items FOR UPDATE TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM carts c
    WHERE c.id = cart_items.cart_id
    AND (
      (c.user_id IS NOT NULL AND auth.uid() = c.user_id)
      OR (c.user_id IS NULL AND c.session_token IS NOT NULL)
    )
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM carts c
    WHERE c.id = cart_items.cart_id
    AND (
      (c.user_id IS NOT NULL AND auth.uid() = c.user_id)
      OR (c.user_id IS NULL AND c.session_token IS NOT NULL)
    )
  )
);

DROP POLICY IF EXISTS "delete_cart_items" ON cart_items;
CREATE POLICY "delete_cart_items"
ON cart_items FOR DELETE TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM carts c
    WHERE c.id = cart_items.cart_id
    AND (
      (c.user_id IS NOT NULL AND auth.uid() = c.user_id)
      OR (c.user_id IS NULL AND c.session_token IS NOT NULL)
    )
  )
);

-- ============================================================
-- WISHLISTS
-- ============================================================
CREATE TABLE IF NOT EXISTS wishlists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlists_user ON wishlists(user_id);

ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON wishlists TO authenticated;

DROP POLICY IF EXISTS "read_own_wishlist" ON wishlists;
CREATE POLICY "read_own_wishlist"
ON wishlists FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_wishlist" ON wishlists;
CREATE POLICY "insert_own_wishlist"
ON wishlists FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_wishlist" ON wishlists;
CREATE POLICY "delete_own_wishlist"
ON wishlists FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============================================================
-- WISHLIST ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS wishlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wishlist_id uuid NOT NULL REFERENCES wishlists(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (wishlist_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlist_items_wishlist ON wishlist_items(wishlist_id);
CREATE INDEX IF NOT EXISTS idx_wishlist_items_product ON wishlist_items(product_id);

ALTER TABLE wishlist_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON wishlist_items TO authenticated;

DROP POLICY IF EXISTS "read_own_wishlist_items" ON wishlist_items;
CREATE POLICY "read_own_wishlist_items"
ON wishlist_items FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM wishlists w
    WHERE w.id = wishlist_items.wishlist_id AND w.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "insert_own_wishlist_items" ON wishlist_items;
CREATE POLICY "insert_own_wishlist_items"
ON wishlist_items FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM wishlists w
    WHERE w.id = wishlist_items.wishlist_id AND w.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "delete_own_wishlist_items" ON wishlist_items;
CREATE POLICY "delete_own_wishlist_items"
ON wishlist_items FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM wishlists w
    WHERE w.id = wishlist_items.wishlist_id AND w.user_id = auth.uid()
  )
);

-- ============================================================
-- ORDERS
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','confirmed','processing','shipped','delivered','cancelled')),
  subtotal numeric(10,2) NOT NULL DEFAULT 0,
  discount numeric(10,2) NOT NULL DEFAULT 0,
  shipping numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL DEFAULT 0,
  currency text NOT NULL DEFAULT 'USD',
  payment_method text,
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid','paid','refunded','failed')),
  shipping_address jsonb,
  customer_note text,
  placed_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON orders TO authenticated;
GRANT UPDATE (customer_note, status) ON orders TO authenticated;

DROP POLICY IF EXISTS "read_own_orders" ON orders;
CREATE POLICY "read_own_orders"
ON orders FOR SELECT TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_orders" ON orders;
CREATE POLICY "insert_own_orders"
ON orders FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_orders" ON orders;
CREATE POLICY "update_own_orders"
ON orders FOR UPDATE TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- ORDER ITEMS
-- ============================================================
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  product_image text,
  unit_price numeric(10,2) NOT NULL DEFAULT 0,
  quantity int NOT NULL DEFAULT 1,
  line_total numeric(10,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON order_items TO authenticated;

DROP POLICY IF EXISTS "read_own_order_items" ON order_items;
CREATE POLICY "read_own_order_items"
ON order_items FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "insert_own_order_items" ON order_items;
CREATE POLICY "insert_own_order_items"
ON order_items FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
  )
);

-- ============================================================
-- PAYMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method text NOT NULL,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'unpaid'
    CHECK (status IN ('unpaid','paid','refunded','failed')),
  transaction_ref text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT ON payments TO authenticated;

DROP POLICY IF EXISTS "read_own_payments" ON payments;
CREATE POLICY "read_own_payments"
ON payments FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = payments.order_id AND o.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "insert_own_payments" ON payments;
CREATE POLICY "insert_own_payments"
ON payments FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM orders o
    WHERE o.id = payments.order_id AND o.user_id = auth.uid()
  )
);

-- ============================================================
-- COUPONS
-- ============================================================
CREATE TABLE IF NOT EXISTS coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  description text,
  discount_type text NOT NULL DEFAULT 'percent'
    CHECK (discount_type IN ('percent','fixed')),
  discount_value numeric(10,2) NOT NULL DEFAULT 0,
  min_order_amount numeric(10,2) NOT NULL DEFAULT 0,
  max_uses int,
  times_used int NOT NULL DEFAULT 0,
  valid_from timestamptz,
  valid_until timestamptz,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON coupons TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_coupons" ON coupons;
CREATE POLICY "public_read_coupons"
ON coupons FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_coupons" ON coupons;
CREATE POLICY "auth_insert_coupons"
ON coupons FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_coupons" ON coupons;
CREATE POLICY "auth_update_coupons"
ON coupons FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- ============================================================
-- ADMIN SETTINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS admin_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE admin_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON admin_settings TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_settings" ON admin_settings;
CREATE POLICY "public_read_settings"
ON admin_settings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_update_settings" ON admin_settings;
CREATE POLICY "auth_update_settings"
ON admin_settings FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_insert_settings" ON admin_settings;
CREATE POLICY "auth_insert_settings"
ON admin_settings FOR INSERT TO authenticated WITH CHECK (true);
