import { navigate } from '../lib/router.js';
import { formatPrice, discountPercent, starUrl, formatNumber, escapeHtml, truncate } from '../lib/format.js';
import { addToCart, toggleWishlist, isInWishlist } from '../lib/api.js';
import { showToast } from '../lib/toast.js';
import { getState } from '../lib/store.js';

export async function renderProductCard(product) {
  const card = document.createElement('div');
  card.className = 'product-card';
  const discount = discountPercent(product.price, product.original_price);
  const wished = await isInWishlist(product.id);

  card.innerHTML = `
    <a href="/product/${product.slug}" class="product-card__link" data-link>
      <div class="product-card__img-wrap">
        ${discount > 0 ? `<span class="product-card__badge">-${discount}%</span>` : ''}
        <img src="${escapeHtml(product.image_url)}" alt="${escapeHtml(product.name)}" loading="lazy" class="product-card__img" />
      </div>
      <div class="product-card__body">
        <h3 class="product-card__name">${escapeHtml(truncate(product.name, 70))}</h3>
        <div class="product-card__rating">
          ${starUrl(product.rating, 14)}
          <span class="product-card__review-count">${formatNumber(product.review_count)}</span>
        </div>
        <div class="product-card__price-row">
          <span class="product-card__price">${formatPrice(product.price)}</span>
          ${product.original_price ? `<span class="product-card__original">${formatPrice(product.original_price)}</span>` : ''}
        </div>
        <p class="product-card__stock">${(product.inventory?.stock_quantity ?? product.stock_quantity ?? 0) > 0 ? 'In Stock' : 'Out of Stock'}</p>
      </div>
    </a>
    <div class="product-card__actions">
      <button class="btn btn--accent btn--sm js-add-cart" ${product.stock_quantity <= 0 ? 'disabled' : ''}>Add to Cart</button>
      <button class="product-card__wish js-wish ${wished ? 'is-active' : ''}" aria-label="Toggle wishlist" title="Wishlist">
        <svg viewBox="0 0 24 24" width="18" height="18" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
      </button>
    </div>
  `;

  card.querySelector('[data-link]').addEventListener('click', (e) => {
    e.preventDefault();
    navigate(`/product/${product.slug}`);
  });

  card.querySelector('.js-add-cart').addEventListener('click', async (e) => {
    e.stopPropagation();
    const btn = e.currentTarget;
    btn.disabled = true;
    const { error } = await addToCart(product.id, 1);
    btn.disabled = false;
    if (error) showToast('Could not add to cart. Please sign in.', 'error');
    else showToast('Added to cart', 'success');
  });

  card.querySelector('.js-wish').addEventListener('click', async (e) => {
    e.stopPropagation();
    const state = getState();
    if (!state.user) {
      showToast('Sign in to save items to your wishlist', 'info');
      navigate('/login');
      return;
    }
    const btn = e.currentTarget;
    const nowWished = await toggleWishlist(product.id);
    btn.classList.toggle('is-active', nowWished);
    btn.querySelector('svg').setAttribute('fill', nowWished ? 'currentColor' : 'none');
  });

  return card;
}
