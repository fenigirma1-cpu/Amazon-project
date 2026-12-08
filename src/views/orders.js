import { fetchOrders } from '../lib/api.js';
import { formatPrice, escapeHtml } from '../lib/format.js';
import { navigate } from '../lib/router.js';
import { getState } from '../lib/store.js';
import { showToast } from '../lib/toast.js';

export async function renderOrders(view) {
  const state = getState();
  if (!state.user) { showToast('Sign in to view orders', 'info'); navigate('/login'); return; }

  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">Your Orders</h1>
      <div class="js-orders-content"><div class="skeleton" style="height:200px;border-radius:8px;"></div></div>
    </div>
  `;

  const contentEl = view.querySelector('.js-orders-content');
  const { data: orders, error } = await fetchOrders();

  if (error) {
    contentEl.innerHTML = '<p class="empty-state">Could not load orders. Please try again.</p>';
    return;
  }
  if (!orders.length) {
    contentEl.innerHTML = `
      <div class="empty-state">
        <div class="empty-state__icon">📦</div>
        <div class="empty-state__title">No orders yet</div>
        <p class="empty-state__text">When you place an order, it will show up here.</p>
        <a href="/products" class="btn btn--accent js-shop">Start Shopping</a>
      </div>`;
    contentEl.querySelector('.js-shop').addEventListener('click', (e) => { e.preventDefault(); navigate('/products'); });
    return;
  }

  contentEl.innerHTML = orders.map((o) => `
    <div class="order-card">
      <div class="order-card__head">
        <div>
          <div class="order-card__meta">Order placed</div>
          <div>${new Date(o.placed_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</div>
        </div>
        <div>
          <div class="order-card__meta">Total</div>
          <div>${formatPrice(o.total)}</div>
        </div>
        <div>
          <div class="order-card__meta">Order #</div>
          <div>${escapeHtml(o.order_number)}</div>
        </div>
      </div>
      <div class="order-card__body">
        <div class="order-card__status order-status--${o.status}">${statusLabel(o.status)}</div>
        <div class="order-card__actions">
          <button class="btn btn--sm btn--primary js-view" data-id="${o.id}">View Order Details</button>
          <button class="btn btn--sm js-track" data-id="${o.id}">Track Package</button>
        </div>
      </div>
    </div>
  `).join('');

  contentEl.querySelectorAll('.js-view').forEach((btn) =>
    btn.addEventListener('click', () => navigate(`/orders/${btn.dataset.id}`))
  );
  contentEl.querySelectorAll('.js-track').forEach((btn) =>
    btn.addEventListener('click', () => navigate(`/orders/${btn.dataset.id}`))
  );
}

export function statusLabel(status) {
  const map = {
    pending: 'Pending', confirmed: 'Confirmed', processing: 'Processing',
    shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled',
  };
  return map[status] || status;
}
