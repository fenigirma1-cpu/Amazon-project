/*
# Real Banner Images

## Summary
Replaces placeholder hero banner images with real stock photos matching each
promotion (tech sale, home essentials, fashion, free shipping strip).

## Changes
- UPDATE banners.image_url by title for the 3 home_hero banners.
- The promo strip banner keeps a simple text image since it renders as a colored strip.
- No schema changes; idempotent by title.
*/

UPDATE banners SET image_url = 'https://images.pexels.com/photos/18311089/pexels-photo-18311089.jpeg?auto=compress&cs=tinysrgb&w=1600' WHERE title = 'Mega Tech Sale';
UPDATE banners SET image_url = 'https://images.pexels.com/photos/5556176/pexels-photo-5556176.jpeg?auto=compress&cs=tinysrgb&w=1600' WHERE title = 'Home Essentials Refresh';
UPDATE banners SET image_url = 'https://images.pexels.com/photos/38561616/pexels-photo-38561616.jpeg?auto=compress&cs=tinysrgb&w=1600' WHERE title = 'New Season Styles';
UPDATE banners SET image_url = 'https://images.pexels.com/photos/36552082/pexels-photo-36552082.png?auto=compress&cs=tinysrgb&w=1600' WHERE title = 'Free shipping on orders over $35';
