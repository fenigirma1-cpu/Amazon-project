import { getWishlist, removeFromWishlist, addToCart } from '../lib/api.js';
import { formatPrice, discountPercent, starUrl, formatNumber, escapeHtml } from '../lib/format.js';
import { navigate } from '../lib/router.js';
import { getState } from '../lib/store.js';
import { showToast } from '../lib/toast.js';

export async function renderWishlist(view) {
  const state = getState();
  if (!state.user) {
    showToast('Sign in to view your wishlist', 'info');
    navigate('/login');
    return;
  }

  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">Your Wishlist</h1>
      <div class="js-wish-content"><div class="skeleton" style="height:200px;border-radius:8px;"></div></div>
    </div>
  `;

  const contentEl = view.querySelector('.js-wish-content');
  const { items } = await getWishlist();

  if (!items.length) {
    contentEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">❤️</div>
        <div class="empty-state__title">Your wishlist is empty</div>
        <p class="empty-state__text">Save products you love to find them easily later.</p>
        <a href="/products" class="btn btn--accent js-shop">Browse Products</a>
      </div>`;
    contentEl.querySelector('.js-shop').addEventListener('click', (e) => { e.preventDefault(); navigate('/products'); });
    return;
  }

  contentEl.innerHTML = `
    <div class="wish-list">
      ${items.map((it) => {
        const p = it.products;
        if (!p) return '';
        const disc = discountPercent(p.price, p.original_price);
        return `
          <div class="wish-item" data-item-id="${it.id}">
            <a href="/product/${p.slug}" class="wish-item__img js-nav" data-href="/product/${p.slug}">
              <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" />
            </a>
            <div class="wish-item__info">
              <a href="/product/${p.slug}" class="wish-item__name js-nav" data-href="/product/${p.slug}">${escapeHtml(p.name)}</a>
              <div class="wish-item__rating">${starUrl(p.rating, 14)} <span>${formatNumber(p.review_count)}</span></div>
              <div class="wish-item__price">
                <strong>${formatPrice(p.price)}</strong>
                ${p.original_price ? `<span class="product-card__original">${formatPrice(p.original_price)}</span><span class="wish-item__save">Save ${disc}%</span>` : ''}
              </div>
            </div>
            <div class="wish-item__actions">
              <button class="btn btn--accent btn--sm js-move-cart" data-product-id="${p.id}">Add to Cart</button>
              <button class="btn btn--sm btn--danger js-remove" data-item-id="${it.id}">Remove</button>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;

  contentEl.querySelectorAll('.js-nav').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); navigate(a.dataset.href); })
  );
  contentEl.querySelectorAll('.js-remove').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const { error } = await removeFromWishlist(btn.dataset.itemId);
      if (error) { showToast('Could not remove item', 'error'); return; }
      showToast('Removed from wishlist', 'info');
      renderWishlist(view);
    })
  );
  contentEl.querySelectorAll('.js-move-cart').forEach((btn) =>
    btn.addEventListener('click', async (e) => {
      const productId = btn.dataset.productId;
      const item = items.find((i) => i.products?.id === productId);
      const { error: cartErr } = await addToCart(productId, 1);
      if (cartErr) { showToast('Could not add to cart', 'error'); return; }
      if (item) await removeFromWishlist(item.id);
      showToast('Moved to cart', 'success');
      renderWishlist(view);
    })
  );
}
