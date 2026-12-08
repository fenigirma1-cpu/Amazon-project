import { fetchProducts } from '../lib/api.js';
import { renderProductCard } from '../components/product-card.js';
import { getCategories } from '../components/header.js';
import { navigate } from '../lib/router.js';
import { escapeHtml } from '../lib/format.js';
import { supabase } from '../lib/supabase.js';

export async function renderHome(view) {
  view.innerHTML = `
    <div class="hero js-hero">
      <div class="hero__track">
        <div class="skeleton" style="position:absolute;inset:0;"></div>
      </div>
    </div>
    <div class="promo-strip">Free shipping on orders over $35</div>
    <div class="container">
      <section class="section">
        <div class="section__header"><h2 class="section__title">Shop by Category</h2></div>
        <div class="cat-grid js-cats">${categorySkeletons(8)}</div>
      </section>
      <section class="section">
        <div class="section__header">
          <h2 class="section__title">Today's Deals</h2>
          <a href="/products?deals=1" class="section__link js-deal-link">See all deals</a>
        </div>
        <div class="product-grid js-deals">${productSkeletons(4)}</div>
      </section>
      <section class="section">
        <div class="section__header">
          <h2 class="section__title">Best Sellers</h2>
          <a href="/products?sort=bestselling" class="section__link js-best-link">See more</a>
        </div>
        <div class="product-grid js-best">${productSkeletons(4)}</div>
      </section>
      <section class="section">
        <div class="section__header">
          <h2 class="section__title">Recommended for You</h2>
        </div>
        <div class="product-grid js-recommended">${productSkeletons(4)}</div>
      </section>
      <section class="section">
        <div class="section__header">
          <h2 class="section__title">Trending Now</h2>
        </div>
        <div class="product-grid js-trending">${productSkeletons(4)}</div>
      </section>
      <section class="section">
        <div class="section__header"><h2 class="section__title">Featured Brands</h2></div>
        <div class="brand-grid js-brands"></div>
      </section>
      <section class="section">
        <div class="section__header"><h2 class="section__title">Recently Viewed</h2></div>
        <div class="recently-viewed js-recent"></div>
      </section>
    </div>
  `;

  view.querySelector('.js-deal-link').addEventListener('click', (e) => { e.preventDefault(); navigate('/products?deals=1'); });
  view.querySelector('.js-best-link').addEventListener('click', (e) => { e.preventDefault(); navigate('/products?sort=bestselling'); });

  loadHero(view);
  loadCategories(view);
  loadProductSection(view, '.js-deals', { flags: { dealOfDay: true }, limit: 8 });
  loadProductSection(view, '.js-best', { flags: { bestseller: true }, limit: 8, sort: 'bestselling' });
  loadProductSection(view, '.js-recommended', { flags: { featured: true }, limit: 8 });
  loadProductSection(view, '.js-trending', { flags: { trending: true }, limit: 8 });
  loadBrands(view);
  renderRecentlyViewed(view);
}

function productSkeletons(n) {
  return Array.from({ length: n }, () => '<div class="skeleton skeleton-card"></div>').join('');
}

function categorySkeletons(n) {
  return Array.from({ length: n }, () => '<div class="skeleton" style="height:180px;border-radius:8px;"></div>').join('');
}

async function loadHero(view) {
  const { data: banners } = await supabase
    .from('banners')
    .select('title, subtitle, image_url, link_url')
    .eq('placement', 'home_hero')
    .eq('is_active', true)
    .order('display_order');

  const hero = view.querySelector('.js-hero');
  const slides = banners && banners.length
    ? banners
    : [{ title: 'Welcome to ShopHaven', subtitle: 'Shop millions of products with fast delivery', image_url: 'https://placehold.co/1600x500/131921/febd69?text=ShopHaven', link_url: '/products' }];

  hero.querySelector('.hero__track').innerHTML = slides.map((b, i) => `
    <div class="hero__slide ${i === 0 ? 'is-active' : ''}" style="background-image:url('${escapeHtml(b.image_url)}')">
      <div class="hero__slide-content">
        <div class="hero__slide-title">${escapeHtml(b.title)}</div>
        <div class="hero__slide-sub">${escapeHtml(b.subtitle || '')}</div>
        <a href="${escapeHtml(b.link_url || '/products')}" class="btn btn--accent js-hero-link">Shop now</a>
      </div>
    </div>
  `).join('') + `
    <button class="hero__arrow hero__arrow--prev js-hero-prev" aria-label="Previous slide">&#8249;</button>
    <button class="hero__arrow hero__arrow--next js-hero-next" aria-label="Next slide">&#8250;</button>
    <div class="hero__dots">${slides.map((_, i) => `<button class="hero__dot ${i === 0 ? 'is-active' : ''}" data-i="${i}" aria-label="Go to slide ${i + 1}"></button>`).join('')}</div>
  `;

  hero.querySelectorAll('.js-hero-link').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); navigate(a.getAttribute('href')); })
  );

  let current = 0;
  const slideEls = hero.querySelectorAll('.hero__slide');
  const dotEls = hero.querySelectorAll('.hero__dot');
  function goTo(i) {
    current = (i + slideEls.length) % slideEls.length;
    slideEls.forEach((s, idx) => s.classList.toggle('is-active', idx === current));
    dotEls.forEach((d, idx) => d.classList.toggle('is-active', idx === current));
  }
  hero.querySelector('.js-hero-prev').addEventListener('click', () => goTo(current - 1));
  hero.querySelector('.js-hero-next').addEventListener('click', () => goTo(current + 1));
  dotEls.forEach((d) => d.addEventListener('click', () => goTo(Number(d.dataset.i))));

  const timer = setInterval(() => goTo(current + 1), 5000);
  return () => clearInterval(timer);
}

async function loadCategories(view) {
  const cats = await getCategories();
  const grid = view.querySelector('.js-cats');
  grid.innerHTML = cats.slice(0, 8).map((c) => `
    <a href="/category/${c.slug}" class="cat-card js-cat-card">
      <div class="cat-card__img" style="display:flex;align-items:center;justify-content:center;background:var(--c-surface-2);">
        <span style="font-size:36px;">${categoryEmoji(c.slug)}</span>
      </div>
      <div>
        <div class="cat-card__name">${escapeHtml(c.name)}</div>
        <div class="cat-card__cta">Shop now</div>
      </div>
    </a>
  `).join('');
  grid.querySelectorAll('.js-cat-card').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); navigate(a.getAttribute('href')); })
  );
}

function categoryEmoji(slug) {
  const map = {
    'electronics': '📺', 'smartphones': '📱', 'computers-laptops': '💻',
    'clothing': '👕', 'shoes': '👟', 'home-kitchen': '🏠',
    'beauty-personal-care': '✨', 'books': '📚', 'sports-fitness': '🏋️',
    'toys': '🧸', 'accessories': '⌚',
  };
  return map[slug] || '🛍️';
}

async function loadProductSection(view, selector, options) {
  const grid = view.querySelector(selector);
  const { data } = await fetchProducts(options);
  if (!grid) return;
  if (!data.length) {
    grid.innerHTML = '<p class="empty-state">No products found.</p>';
    return;
  }
  grid.innerHTML = '';
  for (const p of data.slice(0, 4)) {
    grid.appendChild(await renderProductCard(p));
  }
}

async function loadBrands(view) {
  const { data: brands } = await supabase
    .from('brands')
    .select('name, slug')
    .eq('is_featured', true)
    .limit(6);
  const grid = view.querySelector('.js-brands');
  if (!grid) return;
  grid.innerHTML = (brands || []).map((b) => `
    <a href="/products?brand=${b.slug}" class="brand-card js-brand-card">
      <div>
        <span class="brand-card__name">${escapeHtml(b.name)}</span>
        <span class="brand-card__tag">Shop the brand</span>
      </div>
    </a>
  `).join('');
  grid.querySelectorAll('.js-brand-card').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); navigate(a.getAttribute('href')); })
  );
}

function getRecentlyViewed() {
  try { return JSON.parse(localStorage.getItem('shophaven_recent') || '[]'); }
  catch { return []; }
}

async function renderRecentlyViewed(view) {
  const recent = getRecentlyViewed().slice(0, 6);
  const container = view.querySelector('.js-recent');
  if (!container) return;
  if (!recent.length) {
    container.innerHTML = '<p style="color:var(--c-text-2);font-size:13px;">Products you view will appear here.</p>';
    return;
  }
  const { data: products } = await supabase
    .from('products')
    .select('id, name, slug, image_url, price')
    .in('slug', recent);
  const bySlug = Object.fromEntries((products || []).map((p) => [p.slug, p]));
  const ordered = recent.map((s) => bySlug[s]).filter(Boolean);
  container.innerHTML = `
    <div class="recently-viewed__grid">
      ${ordered.map((p) => `
        <div class="recently-viewed__item">
          <a href="/product/${p.slug}" class="js-recent-link">
            <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" />
            <div>${escapeHtml(p.name.slice(0, 40))}</div>
            <div style="font-weight:700;">$${Number(p.price).toFixed(2)}</div>
          </a>
        </div>
      `).join('')}
    </div>
  `;
  container.querySelectorAll('.js-recent-link').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); navigate(a.getAttribute('href')); })
  );
}

export function trackRecentlyViewed(slug) {
  const list = getRecentlyViewed().filter((s) => s !== slug);
  list.unshift(slug);
  localStorage.setItem('shophaven_recent', JSON.stringify(list.slice(0, 12)));
}
