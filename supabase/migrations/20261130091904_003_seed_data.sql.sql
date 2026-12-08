/*
# Seed Data: Categories, Brands, Products, Inventory, Banners, Coupons, Settings

## Summary
Populates the ShopHaven catalog with sample data so the homepage and product pages
render immediately: 11 categories, 8 brands, ~30 products across categories with
inventory rows, 4 hero/promo banners, 2 demo coupons, and basic site settings.

## Seeded Content
- 11 top-level categories (Electronics, Smartphones, Computers, Clothing, Shoes,
  Home & Kitchen, Beauty, Books, Sports & Fitness, Toys, Accessories).
- 8 brands (ShopHaven, NordTech, Lumina, UrbanWear, TerraHome, PureGlow, PagePress,
  ApexFit).
- 30 products spread across categories with prices, discount original_prices,
  ratings, and flags (is_featured / is_bestseller / is_trending / is_deal_of_day).
- A product_inventory row for each product with realistic stock counts.
- 4 banners (3 home_hero + 1 promo_strip).
- 2 coupons (WELCOME10 = 10% off, SAVE25 = $25 off $200+).
- admin_settings: site_name, free_shipping_threshold, default_currency, etc.

## Notes
- Product image_url uses placehold.co URLs that display the product name and price,
  making them clear placeholders that admins can replace via the image upload flow.
- Products are referenced by stable slugs in any later seed that needs to link to
  them (no hardcoded uuids).
- Re-runnable: uses ON CONFLICT DO NOTHING for unique keys where possible.
*/

-- ============================================================
-- CATEGORIES
-- ============================================================
INSERT INTO categories (name, slug, icon, display_order, is_active) VALUES
('Electronics', 'electronics', 'tv', 1, true),
('Smartphones', 'smartphones', 'smartphone', 2, true),
('Computers & Laptops', 'computers-laptops', 'laptop', 3, true),
('Clothing', 'clothing', 'shirt', 4, true),
('Shoes', 'shoes', 'footprints', 5, true),
('Home & Kitchen', 'home-kitchen', 'home', 6, true),
('Beauty & Personal Care', 'beauty-personal-care', 'sparkles', 7, true),
('Books', 'books', 'book-open', 8, true),
('Sports & Fitness', 'sports-fitness', 'dumbbell', 9, true),
('Toys', 'toys', 'gamepad-2', 10, true),
('Accessories', 'accessories', 'watch', 11, true)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- BRANDS
-- ============================================================
INSERT INTO brands (name, slug, logo_url, is_featured) VALUES
('ShopHaven', 'shophaven', 'https://placehold.co/200x80/131921/ffffff?text=ShopHaven', true),
('NordTech', 'nordtech', 'https://placehold.co/200x80/131921/ffffff?text=NordTech', true),
('Lumina', 'lumina', 'https://placehold.co/200x80/131921/ffffff?text=Lumina', true),
('UrbanWear', 'urbanwear', 'https://placehold.co/200x80/131921/ffffff?text=UrbanWear', true),
('TerraHome', 'terrahome', 'https://placehold.co/200x80/131921/ffffff?text=TerraHome', true),
('PureGlow', 'pureglow', 'https://placehold.co/200x80/131921/ffffff?text=PureGlow', true),
('PagePress', 'pagepress', 'https://placehold.co/200x80/131921/ffffff?text=PagePress', true),
('ApexFit', 'apexfit', 'https://placehold.co/200x80/131921/ffffff?text=ApexFit', true)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- PRODUCTS
-- Uses a helper to map category slugs -> ids and brand slugs -> ids.
-- ============================================================
INSERT INTO products (name, slug, description, long_description, price, original_price, category_id, brand_id, sku, image_url, rating, review_count, is_featured, is_bestseller, is_trending, is_deal_of_day)
SELECT
  p.name, p.slug, p.description, p.long_description, p.price, p.original_price,
  c.id, b.id, p.sku, p.image_url, p.rating, p.review_count,
  p.is_featured, p.is_bestseller, p.is_trending, p.is_deal_of_day
FROM (VALUES
  -- Electronics
  ('Aurora Wireless Noise-Cancelling Headphones', 'aurora-wireless-headphones',
   'Over-ear wireless headphones with active noise cancellation and 30h battery.',
   'Immerse yourself in studio-grade sound with the Aurora Wireless Headphones. Featuring hybrid active noise cancellation, plush memory-foam ear cushions, and a 30-hour battery life, these headphones are built for all-day listening. Bluetooth 5.3 with multipoint pairing lets you switch between devices instantly.',
   129.99, 199.99, 'electronics', 'lumina', 'AURORA-NC-001',
   'https://placehold.co/600x600/f3f4f6/131921?text=Aurora+Headphones', 4.7, 1284, true, true, true, true),
  ('NordTech 4K Action Camera', 'nordtech-4k-action-camera',
   'Waterproof 4K action camera with electronic stabilization and accessory kit.',
   'Capture every adventure in stunning 4K with the NordTech Action Camera. Waterproof to 40m, built-in electronic image stabilization, and a 2-inch touchscreen. Includes a comprehensive mounting accessory kit.',
   89.99, 149.99, 'electronics', 'nordtech', 'NT-ACT-4K',
   'https://placehold.co/600x600/f3f4f6/131921?text=Action+Camera', 4.5, 642, false, true, true, true),
  ('Lumina Bluetooth Speaker', 'lumina-bluetooth-speaker',
   'Portable waterproof Bluetooth speaker with 20h playtime and deep bass.',
   'Take the party anywhere with the Lumina Bluetooth Speaker. IPX7 waterproof, 20 hours of playtime, and room-filling 360-degree sound with punchy bass. Pair two speakers for stereo.',
   49.99, 79.99, 'electronics', 'lumina', 'LUM-SPK-20',
   'https://placehold.co/600x600/f3f4f6/131921?text=BT+Speaker', 4.6, 938, true, true, false, false),
  ('NordTech Smart Wi-Fi Router', 'nordtech-wifi-router',
   'Dual-band Wi-Fi 6 router covering up to 2500 sq ft with 6 simultaneous streams.',
   'Upgrade your home network with the NordTech Wi-Fi 6 Router. Dual-band speeds up to 3.2 Gbps, coverage up to 2500 sq ft, and support for 6 simultaneous streams. Smart parental controls included.',
   109.99, 159.99, 'electronics', 'nordtech', 'NT-RTR-W6',
   'https://placehold.co/600x600/f3f4f6/131921?text=Wi-Fi+Router', 4.3, 311, false, false, true, false),

  -- Smartphones
  ('NordTech Pro 5G Smartphone 128GB', 'nordtech-pro-5g-128',
   '6.5-inch 5G smartphone with triple 50MP camera and 5000mAh battery.',
   'The NordTech Pro 5G delivers flagship performance at a mid-range price. 6.5-inch AMOLED display, triple 50MP camera system with night mode, Snapdragon processor, and a 5000mAh battery that lasts two days.',
   499.99, 699.99, 'smartphones', 'nordtech', 'NT-PRO-5G-128',
   'https://placehold.co/600x600/f3f4f6/131921?text=Pro+5G+Phone', 4.6, 1521, true, true, true, true),
  ('Lumina Lite 4G Phone 64GB', 'lumina-lite-4g-64',
   'Affordable 6.1-inch 4G phone with dual camera and all-day battery.',
   'The Lumina Lite is the perfect everyday phone. 6.1-inch HD+ display, dual 13MP camera, and an all-day battery. Expandable storage up to 512GB.',
   149.99, 219.99, 'smartphones', 'lumina', 'LUM-LTE-64',
   'https://placehold.co/600x600/f3f4f6/131921?text=Lite+Phone', 4.2, 487, false, true, false, false),
  ('NordTech Flip Foldable Phone', 'nordtech-flip-foldable',
   'Foldable flip phone with 6.7-inch flexible AMOLED and 12GB RAM.',
   'Experience the future with the NordTech Flip. A 6.7-inch flexible AMOLED display that folds in half, 12GB RAM, 256GB storage, and a cover screen for quick notifications.',
   899.99, 1199.99, 'smartphones', 'nordtech', 'NT-FLIP-256',
   'https://placehold.co/600x600/f3f4f6/131921?text=Flip+Phone', 4.4, 209, true, false, true, false),

  -- Computers & Laptops
  ('NordTech UltraBook 14 Laptop', 'nordtech-ultrabook-14',
   '14-inch ultralight laptop with 16GB RAM, 512GB SSD, and 18h battery.',
   'The NordTech UltraBook 14 weighs just 1.1kg and packs a 14-inch FHD display, 16GB RAM, 512GB NVMe SSD, and an 18-hour battery. Perfect for work on the go.',
   749.99, 999.99, 'computers-laptops', 'nordtech', 'NT-UB-14-512',
   'https://placehold.co/600x600/f3f4f6/131921?text=UltraBook+14', 4.7, 873, true, true, true, true),
  ('NordTech Gaming Desktop RTX', 'nordtech-gaming-desktop',
   'Gaming desktop with RTX graphics, 32GB RAM, and 1TB SSD + RGB lighting.',
   'Dominate every game with the NordTech Gaming Desktop. RTX 4060 graphics, 32GB DDR5 RAM, 1TB NVMe SSD, and liquid cooling with customizable RGB lighting.',
   1299.99, 1699.99, 'computers-laptops', 'nordtech', 'NT-GRIG-1TB',
   'https://placehold.co/600x600/f3f4f6/131921?text=Gaming+Desktop', 4.8, 412, true, true, true, false),
  ('Lumina 27-inch 4K Monitor', 'lumina-27-4k-monitor',
   '27-inch 4K UHD IPS monitor with 99% sRGB and USB-C 65W charging.',
   'The Lumina 27-inch 4K monitor delivers stunning clarity with an IPS panel, 99% sRGB color accuracy, and USB-C 65W charging. Perfect for creative work and productivity.',
   329.99, 449.99, 'computers-laptops', 'lumina', 'LUM-MON-27-4K',
   'https://placehold.co/600x600/f3f4f6/131921?text=4K+Monitor', 4.5, 356, false, true, false, true),
  ('NordTech Wireless Mechanical Keyboard', 'nordtech-mech-keyboard',
   'Wireless mechanical keyboard with hot-swappable switches and RGB backlight.',
   'Type and game with the NordTech Wireless Mechanical Keyboard. Hot-swappable switches, per-key RGB backlight, and tri-mode connectivity (Bluetooth, 2.4GHz, USB-C).',
   79.99, 119.99, 'computers-laptops', 'nordtech', 'NT-KBD-MECH',
   'https://placehold.co/600x600/f3f4f6/131921?text=Mech+Keyboard', 4.6, 528, true, false, true, true),

  -- Clothing
  ('UrbanWear Classic Denim Jacket', 'urbanwear-denim-jacket',
   'Timeless unisex denim jacket made from 100% organic cotton.',
   'A wardrobe staple reimagined. The UrbanWear Classic Denim Jacket is made from 100% organic cotton with a relaxed fit and vintage wash. Pairs with everything.',
   59.99, 89.99, 'clothing', 'urbanwear', 'UW-DNM-JKT',
   'https://placehold.co/600x600/f3f4f6/131921?text=Denim+Jacket', 4.4, 231, true, true, false, false),
  ('UrbanWear Merino Wool Sweater', 'urbanwear-merino-sweater',
   'Soft merino wool crew-neck sweater in five colors.',
   'Stay warm in style with the UrbanWear Merino Wool Sweater. Naturally temperature-regulating, odor-resistant, and available in five versatile colors.',
   69.99, 99.99, 'clothing', 'urbanwear', 'UW-MER-SWT',
   'https://placehold.co/600x600/f3f4f6/131921?text=Merino+Sweater', 4.7, 184, false, true, true, false),
  ('UrbanWear Performance Joggers', 'urbanwear-performance-joggers',
   'Lightweight moisture-wicking joggers with four-way stretch.',
   'Move freely in the UrbanWear Performance Joggers. Moisture-wicking fabric, four-way stretch, and a tapered fit. Perfect for training or lounging.',
   39.99, 59.99, 'clothing', 'urbanwear', 'UW-JOG-PERF',
   'https://placehold.co/600x600/f3f4f6/131921?text=Joggers', 4.3, 412, false, false, true, true),

  -- Shoes
  ('ApexFit Trail Running Shoes', 'apexfit-trail-running-shoes',
   'All-terrain trail running shoes with grippy outsole and cushioned midsole.',
   'Conquer any trail with the ApexFit Trail Running Shoes. A rugged grippy outsole, responsive cushioned midsole, and breathable mesh upper keep you going for miles.',
   84.99, 129.99, 'shoes', 'apexfit', 'AF-TRL-RUN',
   'https://placehold.co/600x600/f3f4f6/131921?text=Trail+Shoes', 4.6, 547, true, true, true, true),
  ('UrbanWear Leather Sneakers', 'urbanwear-leather-sneakers',
   'Minimalist full-grain leather sneakers with memory-foam insole.',
   'Effortless style meets all-day comfort. The UrbanWear Leather Sneakers feature full-grain leather, a memory-foam insole, and a minimalist silhouette.',
   74.99, 109.99, 'shoes', 'urbanwear', 'UW-SNK-LTR',
   'https://placehold.co/600x600/f3f4f6/131921?text=Leather+Sneakers', 4.5, 298, false, true, false, false),
  ('ApexFit Cross-Training Shoes', 'apexfit-cross-training-shoes',
   'Versatile cross-training shoes with stable heel and flexible forefoot.',
   'Built for the gym and beyond. The ApexFit Cross-Training Shoes offer a stable heel for lifting and a flexible forefoot for sprints. Durable rubber outsole.',
   94.99, 139.99, 'shoes', 'apexfit', 'AF-CRS-TRN',
   'https://placehold.co/600x600/f3f4f6/131921?text=Cross+Trainers', 4.4, 176, true, false, true, false),

  -- Home & Kitchen
  ('TerraHome Espresso Machine', 'terrahome-espresso-machine',
   '15-bar pump espresso machine with milk frother and removable tank.',
   'Barista-quality coffee at home. The TerraHome Espresso Machine features a 15-bar Italian pump, built-in milk frother, and a removable 1.5L water tank.',
   149.99, 229.99, 'home-kitchen', 'terrahome', 'TH-ESP-15',
   'https://placehold.co/600x600/f3f4f6/131921?text=Espresso+Machine', 4.7, 834, true, true, true, true),
  ('TerraHome Air Fryer 6QT', 'terrahome-air-fryer-6qt',
   '6-quart digital air fryer with 8 presets and dishwasher-safe basket.',
   'Crispy, healthy meals with less oil. The TerraHome 6QT Air Fryer features 8 one-touch presets, a digital touchscreen, and a dishwasher-safe nonstick basket.',
   69.99, 119.99, 'home-kitchen', 'terrahome', 'TH-AF-6QT',
   'https://placehold.co/600x600/f3f4f6/131921?text=Air+Fryer', 4.6, 1203, true, true, true, true),
  ('TerraHome Ceramic Cookware Set', 'terrahome-ceramic-cookware-set',
   '12-piece nonstick ceramic cookware set, PFOA-free, induction-ready.',
   'Cook healthier with the TerraHome 12-Piece Ceramic Cookware Set. Nonstick, PFOA-free, and induction-ready. Includes pots, pans, and utensils.',
   119.99, 179.99, 'home-kitchen', 'terrahome', 'TH-CER-12',
   'https://placehold.co/600x600/f3f4f6/131921?text=Cookware+Set', 4.5, 467, false, true, false, false),
  ('TerraHome Robot Vacuum', 'terrahome-robot-vacuum',
   'Smart robot vacuum with LiDAR mapping, app control, and 120min runtime.',
   'Let the TerraHome Robot Vacuum do the cleaning. LiDAR navigation maps your home, app control lets you schedule cleans, and a 120-minute battery covers large homes.',
   199.99, 299.99, 'home-kitchen', 'terrahome', 'TH-RV-LID',
   'https://placehold.co/600x600/f3f4f6/131921?text=Robot+Vacuum', 4.4, 389, true, false, true, true),

  -- Beauty & Personal Care
  ('PureGlow Vitamin C Serum', 'pureglow-vitamin-c-serum',
   'Brightening vitamin C serum with hyaluronic acid for radiant skin.',
   'Reveal radiant skin with the PureGlow Vitamin C Serum. Formulated with 15% vitamin C and hyaluronic acid to brighten, hydrate, and even skin tone.',
   24.99, 39.99, 'beauty-personal-care', 'pureglow', 'PG-VTC-SER',
   'https://placehold.co/600x600/f3f4f6/131921?text=Vitamin+C+Serum', 4.6, 1456, true, true, true, true),
  ('PureGlow Hair Dryer Ionic', 'pureglow-ionic-hair-dryer',
   'Professional ionic hair dryer with ceramic coating and 3 heat settings.',
   'Salon results at home. The PureGlow Ionic Hair Dryer uses ionic technology to reduce frizz, with a ceramic coating and three heat/two speed settings.',
   44.99, 69.99, 'beauty-personal-care', 'pureglow', 'PG-DRY-ION',
   'https://placehold.co/600x600/f3f4f6/131921?text=Hair+Dryer', 4.5, 612, false, true, false, false),
  ('PureGloom Skincare Gift Set', 'pureglow-skincare-gift-set',
   '4-piece skincare gift set: cleanser, toner, serum, and moisturizer.',
   'The perfect gift for glowing skin. The PureGlow Skincare Gift Set includes a cleanser, toner, vitamin C serum, and moisturizer in travel-friendly sizes.',
   49.99, 79.99, 'beauty-personal-care', 'pureglow', 'PG-GFT-SKN',
   'https://placehold.co/600x600/f3f4f6/131921?text=Skincare+Set', 4.7, 328, true, false, true, true),

  -- Books
  ('The Infinite Shore - Hardcover Novel', 'infinite-shore-novel',
   'Bestselling literary fiction about memory, loss, and the sea.',
   'A breathtaking novel about a woman returning to her childhood coastal town. The Infinite Shore is a haunting meditation on memory, loss, and the pull of the sea.',
   18.99, 27.99, 'books', 'pagepress', 'PP-INF-SHR',
   'https://placehold.co/600x600/f3f4f6/131921?text=Infinite+Shore', 4.8, 932, true, true, true, false),
  ('Cooking with Terra - Cookbook', 'cooking-with-terra-cookbook',
   '200 everyday recipes from the TerraHome kitchen, full-color photos.',
   '200 simple, delicious recipes for every day. Cooking with Terra includes full-color photos, meal plans, and tips for stocking a modern kitchen.',
   22.99, 34.99, 'books', 'pagepress', 'PP-COK-TER',
   'https://placehold.co/600x600/f3f4f6/131921?text=Cookbook', 4.6, 412, false, true, false, false),
  ('Mindful Productivity - Paperback', 'mindful-productivity-paperback',
   'A practical guide to focused work without burnout.',
   'Work smarter, not harder. Mindful Productivity offers science-backed strategies for deep focus, sustainable energy, and beating burnout.',
   14.99, 21.99, 'books', 'pagepress', 'PP-MND-PRD',
   'https://placehold.co/600x600/f3f4f6/131921?text=Mindful+Book', 4.5, 267, false, false, true, true),

  -- Sports & Fitness
  ('ApexFit Adjustable Dumbbell Set', 'apexfit-adjustable-dumbbell-set',
   'Adjustable dumbbells 5-52.5 lbs per hand with quick-select dial.',
   'A full set of weights in one compact pair. The ApexFit Adjustable Dumbbells go from 5 to 52.5 lbs per hand with a quick-select dial. Replaces 15 sets of weights.',
   199.99, 299.99, 'sports-fitness', 'apexfit', 'AF-DBL-ADJ',
   'https://placehold.co/600x600/f3f4f6/131921?text=Dumbbell+Set', 4.7, 524, true, true, true, true),
  ('ApexFit Resistance Band Kit', 'apexfit-resistance-band-kit',
   '5-band resistance kit with door anchor, handles, and carry bag.',
   'Train anywhere with the ApexFit Resistance Band Kit. Five color-coded bands (10-50 lbs), door anchor, cushioned handles, and ankle straps.',
   29.99, 49.99, 'sports-fitness', 'apexfit', 'AF-RST-KIT',
   'https://placehold.co/600x600/f3f4f6/131921?text=Resistance+Bands', 4.5, 389, false, true, false, false),
  ('ApexFit Yoga Mat Pro', 'apexfit-yoga-mat-pro',
   '6mm extra-thick non-slip yoga mat with alignment lines and strap.',
   'Find your balance on the ApexFit Yoga Mat Pro. 6mm of cushioning, non-slip texture, alignment lines, and an included carry strap.',
   34.99, 54.99, 'sports-fitness', 'apexfit', 'AF-YGA-PRO',
   'https://placehold.co/600x600/f3f4f6/131921?text=Yoga+Mat', 4.6, 478, true, false, true, true),

  -- Toys
  ('BuildBot Robotics Kit for Kids', 'buildbot-robotics-kit',
   'STEM robotics building kit with 200 pieces and app-guided projects.',
   'Spark a love of engineering with the BuildBot Robotics Kit. 200 pieces, app-guided projects, and a programmable motor. Ages 8+.',
   59.99, 89.99, 'toys', 'shophaven', 'SH-RBT-KID',
   'https://placehold.co/600x600/f3f4f6/131921?text=Robotics+Kit', 4.7, 341, true, true, true, true),
  ('Woodland Adventure Playset', 'woodland-adventure-playset',
   'Wooden forest playset with 12 animal figures and a carry case.',
   'Open-ended imaginative play with the Woodland Adventure Playset. 12 hand-crafted wooden animal figures and a sturdy carry case.',
   39.99, 59.99, 'toys', 'shophaven', 'SH-WOD-PLS',
   'https://placehold.co/600x600/f3f4f6/131921?text=Woodland+Playset', 4.5, 178, false, true, false, false),

  -- Accessories
  ('Lumina Smart Watch Series 5', 'lumina-smart-watch-series-5',
   'Smartwatch with GPS, heart-rate, SpO2, 7-day battery, and AMOLED display.',
   'Your health on your wrist. The Lumina Smart Watch Series 5 tracks heart rate, SpO2, sleep, and 100+ workouts. Built-in GPS, 7-day battery, and a vibrant AMOLED display.',
   119.99, 179.99, 'accessories', 'lumina', 'LUM-SW-S5',
   'https://placehold.co/600x600/f3f4f6/131921?text=Smart+Watch', 4.6, 1023, true, true, true, true),
  ('ShopHaven Leather Backpack', 'shophaven-leather-backpack',
   'Full-grain leather laptop backpack with USB charging port and water resistance.',
   'Carry it all in style. The ShopHaven Leather Backpack fits a 15-inch laptop, features a built-in USB charging port, water-resistant full-grain leather, and a lifetime warranty.',
   89.99, 149.99, 'accessories', 'shophaven', 'SH-BPK-LTR',
   'https://placehold.co/600x600/f3f4f6/131921?text=Leather+Backpack', 4.7, 487, true, true, true, false),
  ('NordTech Wireless Charging Pad', 'nordtech-wireless-charging-pad',
   '15W fast wireless charging pad with LED indicator and anti-slip surface.',
   'Drop and charge. The NordTech Wireless Charging Pad delivers 15W fast charging for Qi-enabled devices, with an LED status indicator and anti-slip surface.',
   19.99, 34.99, 'accessories', 'nordtech', 'NT-WCH-15',
   'https://placehold.co/600x600/f3f4f6/131921?text=Charging+Pad', 4.4, 256, false, false, true, true),
  ('ShopHaven Bluetooth Earbuds Pro', 'shophaven-earbuds-pro',
   'True wireless earbuds with ANC, 24h total battery, and wireless charging case.',
   'Compact sound, powerful performance. The ShopHaven Earbuds Pro feature active noise cancellation, 24 hours total battery with the wireless charging case, and IPX5 sweat resistance.',
   69.99, 109.99, 'accessories', 'shophaven', 'SH-EBD-PRO',
   'https://placehold.co/600x600/f3f4f6/131921?text=Earbuds+Pro', 4.5, 712, true, true, true, true)
) AS p(name, slug, description, long_description, price, original_price, cat_slug, brand_slug, sku, image_url, rating, review_count, is_featured, is_bestseller, is_trending, is_deal_of_day)
JOIN categories c ON c.slug = p.cat_slug
LEFT JOIN brands b ON b.slug = p.brand_slug
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- PRODUCT INVENTORY (one row per product)
-- ============================================================
INSERT INTO product_inventory (product_id, stock_quantity, low_stock_threshold)
SELECT id, 
  CASE 
    WHEN is_bestseller THEN 80
    WHEN is_deal_of_day THEN 25
    ELSE 40
  END,
  5
FROM products
ON CONFLICT (product_id) DO NOTHING;

-- ============================================================
-- BANNERS
-- ============================================================
INSERT INTO banners (title, subtitle, image_url, link_url, display_order, is_active, placement) VALUES
('Mega Tech Sale', 'Up to 40% off electronics and smartphones',
 'https://placehold.co/1600x500/131921/ffffff?text=Mega+Tech+Sale', 'pages/products.html?category=electronics', 1, true, 'home_hero'),
('Home Essentials Refresh', 'Upgrade your kitchen from $29.99',
 'https://placehold.co/1600x500/232f3e/febd69?text=Home+Essentials', 'pages/products.html?category=home-kitchen', 2, true, 'home_hero'),
('New Season Styles', 'Fresh clothing and shoes for every day',
 'https://placehold.co/1600x500/37475a/ffffff?text=New+Season+Styles', 'pages/products.html?category=clothing', 3, true, 'home_hero'),
('Free shipping on orders over $35', 'Shop millions of products with fast delivery',
 'https://placehold.co/1600x120/febd69/131921?text=Free+Shipping+Over+$35', 'pages/products.html', 1, true, 'promo_strip')
ON CONFLICT DO NOTHING;

-- ============================================================
-- COUPONS
-- ============================================================
INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_uses, is_active, valid_from, valid_until) VALUES
('WELCOME10', '10% off your first order', 'percent', 10, 0, 1000, true, now(), now() + interval '365 days'),
('SAVE25', '$25 off orders over $200', 'fixed', 25, 200, 500, true, now(), now() + interval '180 days')
ON CONFLICT (code) DO NOTHING;

-- ============================================================
-- ADMIN SETTINGS
-- ============================================================
INSERT INTO admin_settings (key, value) VALUES
('site_name', 'ShopHaven'),
('free_shipping_threshold', '35'),
('default_currency', 'USD'),
('currency_symbol', '$'),
('announcement_bar_text', 'Free shipping on orders over $35 - Shop now!'),
('hero_autoplay_seconds', '5'),
('newsletter_enabled', 'true'),
('contact_email', 'support@shophaven.example')
ON CONFLICT (key) DO NOTHING;
