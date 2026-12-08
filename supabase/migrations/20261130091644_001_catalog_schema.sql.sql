/*
# Catalog Schema: Categories, Products, Images, Banners, Brands, Reviews, Inventory

## Summary
Creates the core product catalog for an Amazon-inspired e-commerce site ("ShopHaven").
Includes categories (hierarchical), brands, products, multiple product images,
product inventory, promotional banners, and customer reviews/ratings.

## New Tables

1. `categories` — Product categories (self-referential for subcategories).
   - id (uuid PK), name, slug (unique), parent_id (nullable FK -> categories.id),
     icon, display_order, is_active, created_at.

2. `brands` — Product brands/featured brands.
   - id (uuid PK), name, slug (unique), logo_url, is_featured, created_at.

3. `products` — Sellable products.
   - id (uuid PK), name, slug (unique), description, long_description,
     price (numeric), original_price (numeric, nullable, for discounts),
     category_id (FK -> categories.id), brand_id (FK -> brands.id, nullable),
     sku (unique), image_url (primary display image), rating (numeric, cached avg),
     review_count (int, cached), is_featured, is_bestseller, is_trending,
     is_deal_of_day, created_at, updated_at.

4. `product_images` — Additional gallery images per product.
   - id (uuid PK), product_id (FK -> products.id ON DELETE CASCADE),
     image_url, display_order.

5. `product_inventory` — Stock tracking per product.
   - id (uuid PK), product_id (unique FK -> products.id ON DELETE CASCADE),
     stock_quantity (int), low_stock_threshold (int), updated_at.

6. `banners` — Promotional hero banners.
   - id (uuid PK), title, subtitle, image_url, link_url, display_order,
     is_active, placement (home_hero / promo_strip), created_at.

7. `reviews` — Customer reviews and ratings (1-5 stars).
   - id (uuid PK), product_id (FK -> products.id ON DELETE CASCADE),
     user_id (uuid, FK -> auth.users ON DELETE CASCADE, nullable),
     author_name (text), rating (int 1-5), title, body, is_verified,
     created_at, updated_at.

## Security (RLS)
- Catalog is public read (anon + authenticated SELECT): products, categories,
  brands, product_images, product_inventory (stock qty only), banners, reviews.
- Writes are restricted to authenticated users (reviews by owner; catalog management
  will be gated by service role / admin flows in later phases).
- RLS enabled on every table. Policies per CRUD verb.
- Grants scoped: SELECT to anon, authenticated; review INSERT/UPDATE/DELETE to authenticated.

## Notes
- `rating` and `review_count` on products are denormalized caches for fast listing
  display; they are maintained by application logic when reviews are inserted.
- Stock quantity is exposed publicly so listing pages can show availability.
- All FKs use ON DELETE CASCADE where child data is owned by the parent.
*/

-- ============================================================
-- CATEGORIES
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  parent_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  icon text,
  display_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON categories TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_categories" ON categories;
CREATE POLICY "public_read_categories"
ON categories FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_categories" ON categories;
CREATE POLICY "auth_insert_categories"
ON categories FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_categories" ON categories;
CREATE POLICY "auth_update_categories"
ON categories FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_categories" ON categories;
CREATE POLICY "auth_delete_categories"
ON categories FOR DELETE TO authenticated USING (true);

-- ============================================================
-- BRANDS
-- ============================================================
CREATE TABLE IF NOT EXISTS brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  logo_url text,
  is_featured boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE brands ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON brands TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_brands" ON brands;
CREATE POLICY "public_read_brands"
ON brands FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_brands" ON brands;
CREATE POLICY "auth_insert_brands"
ON brands FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_brands" ON brands;
CREATE POLICY "auth_update_brands"
ON brands FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_brands" ON brands;
CREATE POLICY "auth_delete_brands"
ON brands FOR DELETE TO authenticated USING (true);

-- ============================================================
-- PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  description text,
  long_description text,
  price numeric(10,2) NOT NULL DEFAULT 0,
  original_price numeric(10,2),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  brand_id uuid REFERENCES brands(id) ON DELETE SET NULL,
  sku text UNIQUE,
  image_url text,
  rating numeric(2,1) NOT NULL DEFAULT 0,
  review_count int NOT NULL DEFAULT 0,
  is_featured boolean NOT NULL DEFAULT false,
  is_bestseller boolean NOT NULL DEFAULT false,
  is_trending boolean NOT NULL DEFAULT false,
  is_deal_of_day boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_brand ON products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON products(slug);
CREATE INDEX IF NOT EXISTS idx_products_featured ON products(is_featured);
CREATE INDEX IF NOT EXISTS idx_products_bestseller ON products(is_bestseller);
CREATE INDEX IF NOT EXISTS idx_products_trending ON products(is_trending);
CREATE INDEX IF NOT EXISTS idx_products_deal ON products(is_deal_of_day);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON products TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_products" ON products;
CREATE POLICY "public_read_products"
ON products FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_products" ON products;
CREATE POLICY "auth_insert_products"
ON products FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_products" ON products;
CREATE POLICY "auth_update_products"
ON products FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_products" ON products;
CREATE POLICY "auth_delete_products"
ON products FOR DELETE TO authenticated USING (true);

-- ============================================================
-- PRODUCT IMAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  image_url text NOT NULL,
  display_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON product_images(product_id);

ALTER TABLE product_images ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON product_images TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_product_images" ON product_images;
CREATE POLICY "public_read_product_images"
ON product_images FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_product_images" ON product_images;
CREATE POLICY "auth_insert_product_images"
ON product_images FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_product_images" ON product_images;
CREATE POLICY "auth_update_product_images"
ON product_images FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_product_images" ON product_images;
CREATE POLICY "auth_delete_product_images"
ON product_images FOR DELETE TO authenticated USING (true);

-- ============================================================
-- PRODUCT INVENTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS product_inventory (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL UNIQUE REFERENCES products(id) ON DELETE CASCADE,
  stock_quantity int NOT NULL DEFAULT 0,
  low_stock_threshold int NOT NULL DEFAULT 5,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_product ON product_inventory(product_id);

ALTER TABLE product_inventory ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON product_inventory TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_inventory" ON product_inventory;
CREATE POLICY "public_read_inventory"
ON product_inventory FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_inventory" ON product_inventory;
CREATE POLICY "auth_insert_inventory"
ON product_inventory FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_inventory" ON product_inventory;
CREATE POLICY "auth_update_inventory"
ON product_inventory FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_inventory" ON product_inventory;
CREATE POLICY "auth_delete_inventory"
ON product_inventory FOR DELETE TO authenticated USING (true);

-- ============================================================
-- BANNERS
-- ============================================================
CREATE TABLE IF NOT EXISTS banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text,
  image_url text NOT NULL,
  link_url text,
  display_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  placement text NOT NULL DEFAULT 'home_hero',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_banners_placement ON banners(placement);

ALTER TABLE banners ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON banners TO anon, authenticated;

DROP POLICY IF EXISTS "public_read_banners" ON banners;
CREATE POLICY "public_read_banners"
ON banners FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_banners" ON banners;
CREATE POLICY "auth_insert_banners"
ON banners FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "auth_update_banners" ON banners;
CREATE POLICY "auth_update_banners"
ON banners FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "auth_delete_banners" ON banners;
CREATE POLICY "auth_delete_banners"
ON banners FOR DELETE TO authenticated USING (true);

-- ============================================================
-- REVIEWS
-- ============================================================
CREATE TABLE IF NOT EXISTS reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  rating int NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title text,
  body text,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON reviews(user_id);

ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON reviews TO authenticated;

DROP POLICY IF EXISTS "public_read_reviews" ON reviews;
CREATE POLICY "public_read_reviews"
ON reviews FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "auth_insert_reviews" ON reviews;
CREATE POLICY "auth_insert_reviews"
ON reviews FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "auth_update_reviews" ON reviews;
CREATE POLICY "auth_update_reviews"
ON reviews FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "auth_delete_reviews" ON reviews;
CREATE POLICY "auth_delete_reviews"
ON reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);
