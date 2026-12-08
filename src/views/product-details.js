import { fetchProductBySlug, fetchRelatedProducts, addToCart, toggleWishlist, isInWishlist } from '../lib/api.js';
import { renderProductCard } from '../components/product-card.js';
import { formatPrice, discountPercent, starUrl, formatNumber, escapeHtml, timeAgo } from '../lib/format.js';
import { navigate } from '../lib/router.js';
import { getState } from '../lib/store.js';
import { showToast } from '../lib/toast.js';
import { trackRecentlyViewed } from './home.js';
import { supabase } from '../lib/supabase.js';

export async function renderProductDetails(view, ctx) {
  const { params } = ctx;
  const { data: product, error } = await fetchProductBySlug(params.slug);

  if (error || !product) {
    view.innerHTML = `
      <div class="page container">
        <div class="empty-state">
          <div class="empty-state__icon">📦</div>
          <div class="empty-state__title">Product not found</div>
          <p class="empty-state__text">This product may have been removed or is unavailable.</p>
          <a href="/" class="btn btn--accent js-back">Continue Shopping</a>
        </div>
      </div>`;
    view.querySelector('.js-back').addEventListener('click', (e) => { e.preventDefault(); navigate('/'); });
    return;
  }

  trackRecentlyViewed(product.slug);

  const discount = discountPercent(product.price, product.original_price);
  const stock = product.inventory?.stock_quantity ?? 0;
  const inStock = stock > 0;
  const state = getState();
  const wished = await isInWishlist(product.id);

  const galleryImages = [product.image_url, ...product.images.map((i) => i.image_url)].filter(Boolean);

  view.innerHTML = `
    <div class="page container">
      <nav class="breadcrumbs" aria-label="Breadcrumb">
        <a href="/" class="js-nav-home">Home</a> ›
        ${product.category ? `<a href="/category/${product.category.slug}" class="js-nav-cat">${escapeHtml(product.category.name)}</a> ›` : ''}
        <span>${escapeHtml(product.name)}</span>
      </nav>

      <div class="product-details">
        <div class="pd-gallery">
          <div class="pd-gallery__thumbs js-thumbs">
            ${galleryImages.map((img, i) => `
              <button class="pd-thumb ${i === 0 ? 'is-active' : ''}" data-src="${escapeHtml(img)}" aria-label="View image ${i + 1}">
                <img src="${escapeHtml(img)}" alt="" loading="lazy" />
              </button>
            `).join('')}
          </div>
          <div class="pd-gallery__main">
            <img id="pdMainImage" src="${escapeHtml(galleryImages[0])}" alt="${escapeHtml(product.name)}" />
            ${discount > 0 ? `<span class="pd-discount-badge">-${discount}%</span>` : ''}
          </div>
        </div>

        <div class="pd-info">
          <h1 class="pd-name">${escapeHtml(product.name)}</h1>
          <div class="pd-brand">by ${escapeHtml(product.brand?.name || 'ShopHaven')}</div>
          <div class="pd-rating">
            ${starUrl(product.rating, 16)}
            <span class="pd-rating-text">${Number(product.rating).toFixed(1)} · ${formatNumber(product.review_count)} ratings</span>
          </div>
          <div class="pd-divider"></div>
          <div class="pd-price-row">
            <span class="pd-price">${formatPrice(product.price)}</span>
            ${product.original_price ? `<span class="pd-original">${formatPrice(product.original_price)}</span><span class="pd-save">Save ${discount}%</span>` : ''}
          </div>
          <div class="pd-stock ${inStock ? 'is-in' : 'is-out'}">
            ${inStock ? `In Stock${stock < 10 ? ` — only ${stock} left!` : ''}` : 'Currently unavailable'}
          </div>
          <div class="pd-description">${escapeHtml(product.description || '')}</div>
          <div class="pd-specs">
            <h3>Details</h3>
            <ul>
              ${product.brand ? `<li><strong>Brand:</strong> ${escapeHtml(product.brand.name)}</li>` : ''}
              <li><strong>Category:</strong> ${escapeHtml(product.category?.name || '—')}</li>
              ${product.sku ? `<li><strong>Item model:</strong> ${escapeHtml(product.sku)}</li>` : ''}
            </ul>
          </div>
        </div>

        <div class="pd-buybox">
          <div class="pd-buybox__price">${formatPrice(product.price)}</div>
          <p class="pd-buybox__ship">FREE delivery for orders over $35</p>
          <div class="pd-qty">
            <label for="pdQty">Qty:</label>
            <select id="pdQty" class="form-select" style="width:70px;">
              ${Array.from({ length: Math.min(10, Math.max(1, stock)) }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('')}
            </select>
          </div>
          <button class="btn btn--accent btn--block js-add-cart" ${!inStock ? 'disabled' : ''}>Add to Cart</button>
          <button class="btn btn--warning btn--block js-buy-now" ${!inStock ? 'disabled' : ''}>Buy Now</button>
          <button class="btn btn--block js-wish ${wished ? 'is-wished' : ''}">
            ${wished ? '♥ Saved to Wishlist' : '♡ Add to Wishlist'}
          </button>
          <p class="pd-secure">Secure transaction · Demo store (simulated payment)</p>
        </div>
      </div>

      <div class="pd-longdesc section">
        <h2 class="section__title">About this item</h2>
        <p style="line-height:1.7;max-width:840px;">${escapeHtml(product.long_description || product.description || '')}</p>
      </div>

      <section class="section">
        <h2 class="section__title">Customer Reviews</h2>
        <div class="reviews-summary">
          <div class="reviews-summary__score">
            <span class="reviews-summary__avg">${Number(product.rating).toFixed(1)}</span>
            ${starUrl(product.rating, 18)}
            <span class="reviews-summary__count">${formatNumber(product.review_count)} global ratings</span>
          </div>
        </div>
        <div class="reviews-list js-reviews">
          ${product.reviews.length ? product.reviews.map((r) => `
            <div class="review">
              <div class="review__head">
                <span class="review__author">${escapeHtml(r.author_name)}</span>
                ${r.is_verified ? '<span class="review__verified">Verified Purchase</span>' : ''}
              </div>
              <div class="review__stars">${starUrl(r.rating, 12)} <span class="review__time">${timeAgo(r.created_at)}</span></div>
              ${r.title ? `<div class="review__title">${escapeHtml(r.title)}</div>` : ''}
              <p class="review__body">${escapeHtml(r.body || '')}</p>
            </div>
          `).join('') : '<p style="color:var(--c-text-2);">No reviews yet. Be the first to review this product!</p>'}
        </div>
        ${state.user ? `
          <form class="review-form js-review-form">
            <h3>Write a review</h3>
            <div class="form-group">
              <label class="form-label">Your rating</label>
              <div class="star-input js-star-input" data-rating="0">
                ${[1,2,3,4,5].map((i) => `<button type="button" class="star-btn" data-v="${i}">★</button>`).join('')}
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="rvTitle">Title</label>
              <input class="form-input" id="rvTitle" type="text" placeholder="Summarize your experience" />
            </div>
            <div class="form-group">
              <label class="form-label" for="rvBody">Your review</label>
              <textarea class="form-textarea" id="rvBody" rows="4" placeholder="What did you like or dislike?"></textarea>
            </div>
            <button type="submit" class="btn btn--accent">Submit Review</button>
          </form>
        ` : '<p style="margin-top:14px;"><a href="/login" class="js-nav-login">Sign in</a> to write a review.</p>'}
      </section>

      <section class="section">
        <h2 class="section__title">Related Products</h2>
        <div class="product-grid js-related">${Array.from({length:4},()=>'<div class="skeleton skeleton-card"></div>').join('')}</div>
      </section>
    </div>
  `;

  // Bind nav links
  view.querySelector('.js-nav-home').addEventListener('click', (e) => { e.preventDefault(); navigate('/'); });
  view.querySelector('.js-nav-cat')?.addEventListener('click', (e) => { e.preventDefault(); navigate(`/category/${product.category.slug}`); });
  view.querySelector('.js-nav-login')?.addEventListener('click', (e) => { e.preventDefault(); navigate('/login'); });

  // Gallery
  const mainImg = view.querySelector('#pdMainImage');
  view.querySelectorAll('.pd-thumb').forEach((btn) => {
    btn.addEventListener('click', () => {
      mainImg.src = btn.dataset.src;
      view.querySelectorAll('.pd-thumb').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
    });
  });

  // Buy actions
  view.querySelector('.js-add-cart').addEventListener('click', async (e) => {
    const qty = Number(view.querySelector('#pdQty').value);
    const { error } = await addToCart(product.id, qty);
    if (error) showToast('Could not add to cart. Please sign in.', 'error');
    else showToast(`Added ${qty} to cart`, 'success');
  });

  view.querySelector('.js-buy-now').addEventListener('click', async () => {
    const qty = Number(view.querySelector('#pdQty').value);
    await addToCart(product.id, qty);
    navigate('/checkout');
  });

  view.querySelector('.js-wish').addEventListener('click', async (e) => {
    if (!getState().user) { showToast('Sign in to save items', 'info'); navigate('/login'); return; }
    const nowWished = await toggleWishlist(product.id);
    const btn = e.currentTarget;
    btn.classList.toggle('is-wished', nowWished);
    btn.textContent = nowWished ? '♥ Saved to Wishlist' : '♡ Add to Wishlist';
  });

  // Related products
  fetchRelatedProducts(product).then(async (related) => {
    const grid = view.querySelector('.js-related');
    grid.innerHTML = '';
    for (const p of related) grid.appendChild(await renderProductCard(p));
    if (!related.length) grid.innerHTML = '<p style="color:var(--c-text-2);">No related products.</p>';
  });

  // Review form
  const reviewForm = view.querySelector('.js-review-form');
  if (reviewForm) {
    const starInput = reviewForm.querySelector('.js-star-input');
    let selected = 0;
    starInput.querySelectorAll('.star-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        selected = Number(btn.dataset.v);
        starInput.dataset.rating = selected;
        starInput.querySelectorAll('.star-btn').forEach((b) => {
          b.classList.toggle('is-filled', Number(b.dataset.v) <= selected);
        });
      });
    });

    reviewForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!selected) { showToast('Please select a star rating', 'error'); return; }
      const title = reviewForm.querySelector('#rvTitle').value.trim();
      const body = reviewForm.querySelector('#rvBody').value.trim();
      const { error: insertError } = await supabase.from('reviews').insert({
        product_id: product.id,
        user_id: getState().user.id,
        author_name: getState().profile?.full_name || getState().user.email.split('@')[0],
        rating: selected,
        title: title || null,
        body: body || null,
        is_verified: false,
      });
      if (insertError) { showToast('Could not submit review', 'error'); return; }

      // Recalculate product rating cache
      const { data: agg } = await supabase
        .from('reviews')
        .select('rating')
        .eq('product_id', product.id);
      const count = agg?.length || 0;
      const avg = count ? agg.reduce((s, r) => s + r.rating, 0) / count : 0;
      await supabase.from('products').update({
        rating: Math.round(avg * 10) / 10,
        review_count: count,
        updated_at: new Date().toISOString(),
      }).eq('id', product.id);

      showToast('Review submitted!', 'success');
      renderProductDetails(view, ctx);
    });
  }
}
