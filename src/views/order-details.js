import { fetchOrderById, cancelOrder } from '../lib/api.js';
import { formatPrice, escapeHtml } from '../lib/format.js';
import { navigate } from '../lib/router.js';
import { getState } from '../lib/store.js';
import { showToast } from '../lib/toast.js';
import { statusLabel } from './orders.js';

const STATUS_FLOW = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export async function renderOrderDetails(view, ctx) {
  const state = getState();
  if (!state.user) { navigate('/login'); return; }

  const { data: order } = await fetchOrderById(ctx.params.id);
  if (!order) {
    view.innerHTML = '<div class="page container"><div class="empty-state"><div class="empty-state__title">Order not found</div></div></div>';
    return;
  }

  const addr = order.shipping_address || {};
  const payment = order.payments?.[0];
  const canCancel = order.status === 'pending';

  view.innerHTML = `
    <div class="page container">
      <a href="/orders" class="js-back-link" style="display:inline-block;margin-bottom:14px;">‹ Back to Your Orders</a>
      <h1 class="page__title">Order ${escapeHtml(order.order_number)}</h1>
      <div class="order-details-layout">
        <div class="order-details-main">
          <div class="order-track-card">
            <h3>Order Status</h3>
            ${order.status === 'cancelled'
              ? '<div class="order-track-cancelled">This order was cancelled.</div>'
              : renderTracker(order.status)}
          </div>
          <div class="order-items-card">
            <h3>Items in this Order</h3>
            ${(order.order_items || []).map((it) => `
              <div class="order-item">
                <img src="${escapeHtml(it.product_image || '')}" alt="" onerror="this.style.visibility='hidden'" />
                <div class="order-item__info">
                  ${it.product_id
                    ? `<a href="#" class="order-item__name js-item-link" data-slug="">${escapeHtml(it.product_name)}</a>`
                    : `<span class="order-item__name">${escapeHtml(it.product_name)}</span>`}
                  <div style="color:var(--c-text-2);font-size:13px;">Qty ${it.quantity} × ${formatPrice(it.unit_price)}</div>
                </div>
                <div class="order-item__total">${formatPrice(it.line_total)}</div>
              </div>
            `).join('')}
          </div>
        </div>
        <aside class="order-details-side">
          <div class="order-summary-card">
            <h3>Order Summary</h3>
            <div class="cart-summary__row"><span>Subtotal</span><span>${formatPrice(order.subtotal)}</span></div>
            <div class="cart-summary__row"><span>Shipping</span><span>${order.shipping === 0 ? 'FREE' : formatPrice(order.shipping)}</span></div>
            <div class="cart-summary__row"><span>Discount</span><span>-${formatPrice(order.discount)}</span></div>
            <div class="cart-summary__row cart-summary__row--total"><span>Total</span><span>${formatPrice(order.total)}</span></div>
          </div>
          <div class="order-summary-card">
            <h3>Shipping Address</h3>
            <p style="font-size:13px;line-height:1.6;">
              ${escapeHtml(addr.full_name || '')}<br/>
              ${escapeHtml(addr.line1 || '')}${addr.line2 ? ', ' + escapeHtml(addr.line2) : ''}<br/>
              ${escapeHtml(addr.city || '')}, ${escapeHtml(addr.state || '')} ${escapeHtml(addr.postal_code || '')}<br/>
              ${escapeHtml(addr.country || '')}
            </p>
          </div>
          <div class="order-summary-card">
            <h3>Payment</h3>
            <p style="font-size:13px;">
              ${escapeHtml(order.payment_method || '—')}<br/>
              Status: <strong>${escapeHtml(order.payment_status)}</strong>
              ${payment ? `<br/>Ref: ${escapeHtml(payment.transaction_ref || '')}` : ''}
            </p>
            <p style="font-size:12px;color:var(--c-text-2);margin-top:6px;">Demo store — simulated payment.</p>
          </div>
          ${canCancel ? '<button class="btn btn--danger btn--block js-cancel">Cancel Order</button>' : ''}
        </aside>
      </div>
    </div>
  `;

  view.querySelector('.js-back-link').addEventListener('click', (e) => { e.preventDefault(); navigate('/orders'); });
  view.querySelectorAll('.js-item-link').forEach((a) =>
    a.addEventListener('click', (e) => { e.preventDefault(); showToast('Product details for past orders are unavailable', 'info'); })
  );

  const cancelBtn = view.querySelector('.js-cancel');
  if (cancelBtn) {
    cancelBtn.addEventListener('click', async () => {
      if (!confirm('Cancel this order? This cannot be undone.')) return;
      const { error } = await cancelOrder(order.id);
      if (error) { showToast('Could not cancel order', 'error'); return; }
      showToast('Order cancelled', 'info');
      renderOrderDetails(view, ctx);
    });
  }
}

function renderTracker(status) {
  const idx = STATUS_FLOW.indexOf(status);
  return `
    <div class="order-tracker">
      ${STATUS_FLOW.map((s, i) => `
        <div class="order-tracker__step ${i <= idx ? 'is-done' : ''} ${i === idx ? 'is-current' : ''}">
          <div class="order-tracker__dot"></div>
          <div class="order-tracker__label">${statusLabel(s)}</div>
        </div>
        ${i < STATUS_FLOW.length - 1 ? `<div class="order-tracker__bar ${i < idx ? 'is-done' : ''}"></div>` : ''}
      `).join('')}
    </div>
  `;
}
