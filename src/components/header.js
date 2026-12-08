import { supabase } from '../lib/supabase.js';
import { getState, subscribe, refreshCartCount } from '../lib/store.js';
import { navigate } from '../lib/router.js';
import { escapeHtml } from '../lib/format.js';

let categoriesCache = null;

export async function getCategories() {
  if (categoriesCache) return categoriesCache;
  const { data } = await supabase
    .from('categories')
    .select('id, name, slug, icon')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  categoriesCache = data || [];
  return categoriesCache;
}

export async function renderHeader() {
  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = buildHeaderHtml();

  bindHeader(header);
  subscribe((state) => updateHeaderCounts(header, state));

  // Search interactions
  bindSearch(header);

  return header;
}

function buildHeaderHtml() {
  return `
  <div class="header__main">
    <button class="header__menu-btn js-menu" aria-label="Open menu">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
    </button>
    <a href="/" class="header__logo" data-link>
      <span class="header__logo-mark">ShopHaven</span>
    </a>

    <div class="header__deliver js-deliver">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
      <div class="header__deliver-text">
        <span class="header__deliver-top">Deliver to</span>
        <span class="header__deliver-bottom">United States</span>
      </div>
    </div>

    <form class="header__search" role="search" autocomplete="off">
      <select class="header__search-cat" aria-label="Search category">
        <option value="">All</option>
      </select>
      <input type="search" class="header__search-input" placeholder="Search ShopHaven" aria-label="Search input" />
      <button type="submit" class="header__search-btn" aria-label="Search">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
      </button>
      <div class="header__suggestions js-suggestions" hidden></div>
    </form>

    <div class="header__actions">
      <a href="/login" class="header__action" data-link>
        <span class="header__action-top">Hello, <span class="js-user-greet">Sign in</span></span>
        <span class="header__action-bottom">Account & Lists</span>
      </a>
      <a href="/orders" class="header__action" data-link>
        <span class="header__action-top">Returns</span>
        <span class="header__action-bottom">& Orders</span>
      </a>
      <a href="/wishlist" class="header__action header__action--icon" data-link aria-label="Wishlist">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
        <span class="header__badge js-wish-badge" hidden>0</span>
      </a>
      <a href="/cart" class="header__action header__action--cart" data-link aria-label="Cart">
        <span class="header__cart-wrap">
          <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
          <span class="header__badge js-cart-badge" hidden>0</span>
        </span>
        <span class="header__action-bottom header__cart-label">Cart</span>
      </a>
    </div>
  </div>
  <nav class="header__subnav js-subnav" aria-label="Secondary">
    <button class="header__subnav-all js-menu">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M3 12h18M3 18h18"/></svg>
      All
    </button>
    <div class="header__subnav-links js-subnav-links"></div>
    <a href="/products?deals=1" class="header__subnav-deal" data-link>Today's Deals</a>
  </nav>
  <div class="header__mobile-menu js-mobile-menu" hidden></div>
  `;
}

function bindHeader(header) {
  header.querySelectorAll('[data-link]').forEach((a) => {
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href.startsWith('http')) return;
      e.preventDefault();
      navigate(href);
    });
  });

  header.querySelectorAll('.js-menu').forEach((btn) =>
    btn.addEventListener('click', () => toggleMobileMenu(header))
  );

  getCategories().then((cats) => {
    const select = header.querySelector('.header__search-cat');
    cats.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.slug;
      opt.textContent = c.name;
      select.appendChild(opt);
    });
    const subnav = header.querySelector('.js-subnav-links');
    subnav.innerHTML = cats
      .slice(0, 8)
      .map((c) => `<a href="/category/${c.slug}" data-link>${escapeHtml(c.name)}</a>`)
      .join('');
    subnav.querySelectorAll('[data-link]').forEach((a) =>
      a.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(a.getAttribute('href'));
      })
    );
    populateMobileMenu(header, cats);
  });
}

function populateMobileMenu(header, cats) {
  const menu = header.querySelector('.js-mobile-menu');
  menu.innerHTML = `
    <div class="mobile-menu__panel">
      <div class="mobile-menu__header">
        <span>Browse ShopHaven</span>
        <button class="mobile-menu__close js-menu-close" aria-label="Close menu">&times;</button>
      </div>
      <a href="/" class="mobile-menu__link" data-link>Home</a>
      <a href="/products" class="mobile-menu__link" data-link>All Products</a>
      <div class="mobile-menu__section">Shop by Category</div>
      ${cats.map((c) => `<a href="/category/${c.slug}" class="mobile-menu__link" data-link>${escapeHtml(c.name)}</a>`).join('')}
      <div class="mobile-menu__section">Help & Settings</div>
      <a href="/orders" class="mobile-menu__link" data-link>Your Orders</a>
      <a href="/wishlist" class="mobile-menu__link" data-link>Your Wishlist</a>
      <a href="/login" class="mobile-menu__link" data-link>Sign In / Register</a>
      <a href="/about" class="mobile-menu__link" data-link>About Us</a>
      <a href="/contact" class="mobile-menu__link" data-link>Contact Us</a>
      <a href="/faq" class="mobile-menu__link" data-link>Help & FAQ</a>
    </div>
  `;
  menu.querySelectorAll('[data-link]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      closeMobileMenu(header);
      navigate(a.getAttribute('href'));
    })
  );
  menu.querySelector('.js-menu-close').addEventListener('click', () => closeMobileMenu(header));
  menu.addEventListener('click', (e) => {
    if (e.target === menu) closeMobileMenu(header);
  });
}

function toggleMobileMenu(header) {
  const menu = header.querySelector('.js-mobile-menu');
  const open = !menu.hidden;
  if (open) closeMobileMenu(header);
  else {
    menu.hidden = false;
    requestAnimationFrame(() => menu.classList.add('is-open'));
    document.body.style.overflow = 'hidden';
  }
}

function closeMobileMenu(header) {
  const menu = header.querySelector('.js-mobile-menu');
  menu.classList.remove('is-open');
  document.body.style.overflow = '';
  setTimeout(() => (menu.hidden = true), 250);
}

function updateHeaderCounts(header, state) {
  const cartBadge = header.querySelector('.js-cart-badge');
  const wishBadge = header.querySelector('.js-wish-badge');
  const greet = header.querySelector('.js-user-greet');
  if (cartBadge) {
    cartBadge.textContent = state.cartCount;
    cartBadge.hidden = state.cartCount === 0;
  }
  if (wishBadge) {
    wishBadge.textContent = state.wishlistCount;
    wishBadge.hidden = state.wishlistCount === 0;
  }
  if (greet) {
    greet.textContent = state.profile?.full_name || state.user?.email?.split('@')[0] || 'Sign in';
  }
}

function bindSearch(header) {
  const form = header.querySelector('.header__search');
  const input = header.querySelector('.header__search-input');
  const cat = header.querySelector('.header__search-cat');
  const suggestions = header.querySelector('.js-suggestions');
  let debounce = null;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    const c = cat.value;
    if (!q) {
      navigate('/products' + (c ? `?category=${c}` : ''));
    } else {
      navigate('/search?q=' + encodeURIComponent(q) + (c ? `&category=${c}` : ''));
    }
    suggestions.hidden = true;
  });

  input.addEventListener('input', () => {
    clearTimeout(debounce);
    const q = input.value.trim();
    if (q.length < 2) {
      suggestions.hidden = true;
      return;
    }
    debounce = setTimeout(() => fetchSuggestions(q, suggestions), 180);
  });

  input.addEventListener('focus', () => {
    if (suggestions.children.length) suggestions.hidden = false;
  });

  document.addEventListener('click', (e) => {
    if (!header.contains(e.target)) suggestions.hidden = true;
  });
}

async function fetchSuggestions(q, container) {
  const { data } = await supabase
    .from('products')
    .select('name, slug')
    .ilike('name', `%${q}%`)
    .limit(6);
  if (!data || !data.length) {
    container.hidden = true;
    return;
  }
  container.innerHTML = data
    .map((p) => `<a class="suggestion" href="/product/${p.slug}" data-link>${escapeHtml(p.name)}</a>`)
    .join('');
  container.querySelectorAll('[data-link]').forEach((a) =>
    a.addEventListener('click', (e) => {
      e.preventDefault();
      container.hidden = true;
      navigate(a.getAttribute('href'));
    })
  );
  container.hidden = false;
}
