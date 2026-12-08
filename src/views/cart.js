import { getCart, updateCartItem, removeCartItem } from '../lib/api.js';
import { formatPrice, discountPercent, escapeHtml } from '../lib/format.js';
import { navigate } from '../lib/router.js';
import { showToast } from '../lib/toast.js';

export async function renderCart(view) {
  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">Shopping Cart</h1>
      <div class="js-cart-content">${cartSkeleton()}</div>
    </div>
  `;

  const contentEl = view.querySelector('.js-cart-content');
  const cart = await getCart();

  if (!cart.items.length) {
    contentEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">🛒</div>
        <div class="empty-state__title">Your cart is empty</div>
        <p class="empty-state__text">Browse the store and add products you love.</p>
        <a href="/products" class="btn btn--accent js-shop-btn">Start Shopping</a>
      </div>`;
    contentEl.querySelector('.js-shop-btn').addEventListener('click', (e) => { e.preventDefault(); navigate('/products'); });
    return;
  }

  let subtotal = 0;
  let totalSavings = 0;
  const rows = cart.items.map((item) => {
    const p = item.product;
    if (!p) return '';
    const lineSubtotal = p.price * item.quantity;
    const lineSavings = p.original_price ? (p.original_price - p.price) * item.quantity : 0;
    subtotal += lineSubtotal;
    totalSavings += lineSavings;
    const disc = discountPercent(p.price, p.original_price);
    return `
      <div class="cart-item">
        <a href="/product/${p.slug}" class="cart-item__img js-nav" data-href="/product/${p.slug}">
          <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}" loading="lazy" />
        </a>
        <div class="cart-item__info">
          <a href="/product/${p.slug}" class="cart-item__name js-nav" data-href="/product/${p.slug}">${escapeHtml(p.name)}</a>
          <div class="cart-item__stock">${lineSubtotal > 0 ? 'In stock' : 'Out of stock'}</div>
          <div class="cart-item__qty">
            <button class="qty-btn js-qty-dec" data-id="${item.id}" data-qty="${item.quantity - 1}" aria-label="Decrease quantity">−</button>
            <span class="cart-item__qty-num">${item.quantity}</span>
            <button class="qty-btn js-qty-inc" data-id="${item.id}" data-qty="${item.quantity + 1}" aria-label="Increase quantity">+</button>
          </div>
          <button class="cart-item__remove js-remove" data-id="${item.id}">Remove</button>
        </div>
        <div class="cart-item__price">
          <div class="cart-item__price-now">${formatPrice(lineSubtotal)}</div>
          ${disc > 0 ? `<div class="cart-item__price-save">Save ${disc}%</div>` : ''}
        </div>
      </div>
    `;
  }).filter(Boolean).join('');

  const shipping = subtotal >= 35 ? 0 : 4.99;
  const total = subtotal + shipping;

  contentEl.innerHTML = `
    <div class="cart-layout">
      <div class="cart-list">
        ${rows}
        <div class="cart-subtotal">
          Subtotal (${cart.items.reduce((s, i) => s + i.quantity, 0)} items):
          <strong>${formatPrice(subtotal)}</strong>
          ${totalSavings > 0 ? `<span class="cart-savings">You save ${formatPrice(totalSavings)}</span>` : ''}
        </div>
      </div>
      <aside class="cart-summary">
        <div class="cart-summary__row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
        <div class="cart-summary__row"><span>Shipping</span><span>${shipping === 0 ? 'FREE' : formatPrice(shipping)}</span></div>
        ${subtotal < 35 ? `<p class="cart-summary__hint">Add ${formatPrice(35 - subtotal)} more for FREE shipping</p>` : ''}
        <div class="cart-summary__row cart-summary__row--total"><span>Total</span><span>${formatPrice(total)}</span></div>
        <button class="btn btn--accent btn--block btn--lg js-checkout">Proceed to Checkout</button>
        <a href="/products" class="btn btn--block js-continue">Continue Shopping</a>
      </aside>
    </div>
  `;

  contentEl.querySelectorAll('.js-nav').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); navigate(a.dataset.href); })
  );
  contentEl.querySelector('.js-continue').addEventListener('click', (e) => { e.preventDefault(); navigate('/products'); });
  contentEl.querySelector('.js-checkout').addEventListener('click', () => navigate('/checkout'));

  contentEl.querySelectorAll('.js-qty-inc, .js-qty-dec').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const qty = Number(btn.dataset.qty);
      if (qty < 1) return;
      const { error } = await updateCartItem(btn.dataset.id, qty);
      if (error) { showToast('Could not update cart', 'error'); return; }
      renderCart(view);
    })
  );

  contentEl.querySelectorAll('.js-remove').forEach((btn) =>
    btn.addEventListener('click', async () => {
      const { error } = await removeCartItem(btn.dataset.id);
      if (error) { showToast('Could not remove item', 'error'); return; }
      showToast('Item removed', 'info');
      renderCart(view);
    })
  );
}

function cartSkeleton() {
  return '<div class="skeleton" style="height:300px;border-radius:8px;"></div>';
}
