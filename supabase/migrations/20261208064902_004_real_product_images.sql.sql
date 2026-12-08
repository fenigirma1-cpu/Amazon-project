/*
# Real Product Images + Banner Link Fixes

## Summary
Replaces the placeholder images (placehold.co) for all seeded products with real
stock photos, and fixes hero banner link_url values so homepage "Shop now"
buttons navigate to valid routes (the SPA serves /products, /category/<slug>).

## Changes
1. UPDATE products.image_url per product slug with Pexels image URLs.
2. UPDATE banners.link_url to SPA-safe relative paths:
   - Mega Tech Sale -> /category/electronics
   - Home Essentials -> /category/home-kitchen
   - New Season Styles -> /category/clothing
   - Promo strip -> /products
3. No schema changes. No data loss. Idempotent (updates by slug).

## Notes
- Later image re-runs of this migration keep working since it targets stable slugs.
*/

-- ============================================================
-- PRODUCTS: real images
-- ============================================================
UPDATE products SET image_url = 'https://images.pexels.com/photos/15840650/pexels-photo-15840650.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'aurora-wireless-headphones';
UPDATE products SET image_url = 'https://images.pexels.com/photos/947407/pexels-photo-947407.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'nordtech-4k-action-camera';
UPDATE products SET image_url = 'https://images.pexels.com/photos/4526407/pexels-photo-4526407.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'lumina-bluetooth-speaker';
UPDATE products SET image_url = 'https://images.pexels.com/photos/18311089/pexels-photo-18311089.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'nordtech-wifi-router';
UPDATE products SET image_url = 'https://images.pexels.com/photos/27212302/pexels-photo-27212302.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'nordtech-pro-5g-128';
UPDATE products SET image_url = 'https://images.pexels.com/photos/1368484/pexels-photo-1368484.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'lumina-lite-4g-64';
UPDATE products SET image_url = 'https://images.pexels.com/photos/8833425/pexels-photo-8833425.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'nordtech-flip-foldable';
UPDATE products SET image_url = 'https://images.pexels.com/photos/12200696/pexels-photo-12200696.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'nordtech-ultrabook-14';
UPDATE products SET image_url = 'https://images.pexels.com/photos/12877898/pexels-photo-12877898.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'nordtech-gaming-desktop';
UPDATE products SET image_url = 'https://images.pexels.com/photos/41302171/pexels-photo-41302171.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'lumina-27-4k-monitor';
UPDATE products SET image_url = 'https://images.pexels.com/photos/18311089/pexels-photo-18311089.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'nordtech-mech-keyboard';
UPDATE products SET image_url = 'https://images.pexels.com/photos/38561616/pexels-photo-38561616.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'urbanwear-denim-jacket';
UPDATE products SET image_url = 'https://images.pexels.com/photos/2765557/pexels-photo-2765557.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'urbanwear-merino-sweater';
UPDATE products SET image_url = 'https://images.pexels.com/photos/8685990/pexels-photo-8685990.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'urbanwear-performance-joggers';
UPDATE products SET image_url = 'https://images.pexels.com/photos/29342144/pexels-photo-29342144.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'apexfit-trail-running-shoes';
UPDATE products SET image_url = 'https://images.pexels.com/photos/29342147/pexels-photo-29342147.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'urbanwear-leather-sneakers';
UPDATE products SET image_url = 'https://images.pexels.com/photos/29342151/pexels-photo-29342151.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'apexfit-cross-training-shoes';
UPDATE products SET image_url = 'https://images.pexels.com/photos/32103303/pexels-photo-32103303.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'terrahome-espresso-machine';
UPDATE products SET image_url = 'https://images.pexels.com/photos/5556176/pexels-photo-5556176.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'terrahome-air-fryer-6qt';
UPDATE products SET image_url = 'https://images.pexels.com/photos/36552082/pexels-photo-36552082.png?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'terrahome-ceramic-cookware-set';
UPDATE products SET image_url = 'https://images.pexels.com/photos/36573009/pexels-photo-36573009.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'terrahome-robot-vacuum';
UPDATE products SET image_url = 'https://images.pexels.com/photos/4841178/pexels-photo-4841178.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'pureglow-vitamin-c-serum';
UPDATE products SET image_url = 'https://images.pexels.com/photos/4841460/pexels-photo-4841460.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'pureglow-ionic-hair-dryer';
UPDATE products SET image_url = 'https://images.pexels.com/photos/39392892/pexels-photo-39392892.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'pureglow-skincare-gift-set';
UPDATE products SET image_url = 'https://images.pexels.com/photos/8207315/pexels-photo-8207315.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'infinite-shore-novel';
UPDATE products SET image_url = 'https://images.pexels.com/photos/9649655/pexels-photo-9649655.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'cooking-with-terra-cookbook';
UPDATE products SET image_url = 'https://images.pexels.com/photos/8447654/pexels-photo-8447654.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'mindful-productivity-paperback';
UPDATE products SET image_url = 'https://images.pexels.com/photos/10518845/pexels-photo-10518845.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'apexfit-adjustable-dumbbell-set';
UPDATE products SET image_url = 'https://images.pexels.com/photos/9073247/pexels-photo-9073247.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'apexfit-resistance-band-kit';
UPDATE products SET image_url = 'https://images.pexels.com/photos/35987/pexels-photo.jpg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'apexfit-yoga-mat-pro';
UPDATE products SET image_url = 'https://images.pexels.com/photos/12442773/pexels-photo-12442773.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'buildbot-robotics-kit';
UPDATE products SET image_url = 'https://images.pexels.com/photos/887821/pexels-photo-887821.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'woodland-adventure-playset';
UPDATE products SET image_url = 'https://images.pexels.com/photos/31541678/pexels-photo-31541678.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'lumina-smart-watch-series-5';
UPDATE products SET image_url = 'https://images.pexels.com/photos/26965828/pexels-photo-26965828.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'shophaven-leather-backpack';
UPDATE products SET image_url = 'https://images.pexels.com/photos/1136589/pexels-photo-1136589.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'nordtech-wireless-charging-pad';
UPDATE products SET image_url = 'https://images.pexels.com/photos/3756985/pexels-photo-3756985.jpeg?auto=compress&cs=tinysrgb&h=650&w=940' WHERE slug = 'shophaven-earbuds-pro';

-- ============================================================
-- BANNERS: fix link_url to valid SPA routes
-- ============================================================
UPDATE banners SET link_url = '/category/electronics' WHERE placement = 'home_hero' AND title = 'Mega Tech Sale';
UPDATE banners SET link_url = '/category/home-kitchen' WHERE placement = 'home_hero' AND title = 'Home Essentials Refresh';
UPDATE banners SET link_url = '/category/clothing' WHERE placement = 'home_hero' AND title = 'New Season Styles';
UPDATE banners SET link_url = '/products' WHERE placement = 'promo_strip';
