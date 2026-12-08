import { fetchOrderByNumber, fetchOrders } from '../lib/api.js';
import { formatPrice, escapeHtml } from '../lib/format.js';
import { navigate } from '../lib/router.js';
import { getState } from '../lib/store.js';
import { statusLabel } from './orders.js';

export async function renderTrackOrder(view) {
  const state = getState();
  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">Track Your Order</h1>
      <div class="track-wrap">
        <div class="auth-card" style="max-width:520px;">
          ${state.user ? `
            <p style="margin-bottom:14px;color:var(--c-text-2);">Enter your order number (e.g. SH-XXXXX-123) or pick a recent order below.</p>
            <form id="trackForm" style="display:flex;gap:8px;">
              <input class="form-input" id="trackNum" placeholder="Order number" required />
              <button type="submit" class="btn btn--accent">Track</button>
            </form>
            <div class="js-recent-orders" style="margin-top:18px;"></div>
          ` : `
            <p>You need to be signed in to track orders.</p>
            <div style="margin-top:14px;"><a href="/login" class="btn btn--accent js-login">Sign In</a></div>
          `}
        </div>
        <div class="js-track-result" style="margin-top:20px;"></div>
      </div>
    </div>
  `;

  if (!state.user) {
    view.querySelector('.js-login').addEventListener('click', (e) => { e.preventDefault(); navigate('/login'); });
    return;
  }

  const resultEl = view.querySelector('.js-track-result');

  async function showOrder(order) {
    if (!order) {
      resultEl.innerHTML = '<div class="empty-state">Order not found. Check the number and try again.</div>';
      return;
    }
    const flow = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];
    const idx = flow.indexOf(order.status);
    resultEl.innerHTML = `
      <div class="order-track-card">
        <h3>Order ${escapeHtml(order.order_number)} — ${statusLabel(order.status)}</h3>
        ${order.status === 'cancelled' ? '<p style="color:var(--c-error);">This order was cancelled.</p>' : `
          <div class="order-tracker">
            ${flow.map((s, i) => `
              <div class="order-tracker__step ${i <= idx ? 'is-done' : ''} ${i === idx ? 'is-current' : ''}">
                <div class="order-tracker__dot"></div>
                <div class="order-tracker__label">${statusLabel(s)}</div>
              </div>
              ${i < flow.length - 1 ? `<div class="order-tracker__bar ${i < idx ? 'is-done' : ''}"></div>` : ''}
            `).join('')}
          </div>
        `}
        <p style="margin-top:14px;color:var(--c-text-2);font-size:13px;">Placed ${new Date(order.placed_at).toLocaleDateString()} · Total ${formatPrice(order.total)}</p>
      </div>
    `;
  }

  view.querySelector('#trackForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const num = view.querySelector('#trackNum').value.trim();
    if (!num) return;
    const { data } = await fetchOrderByNumber(num);
    showOrder(data);
  });

  const { data: orders } = await fetchOrders();
  const recent = view.querySelector('.js-recent-orders');
  if (orders && orders.length) {
    recent.innerHTML = `
      <h3 style="font-size:14px;margin-bottom:8px;">Recent orders</h3>
      ${orders.slice(0, 3).map((o) => `
        <button class="btn btn--sm js-pick" data-num="${escapeHtml(o.order_number)}" style="margin:0 6px 6px 0;">
          ${escapeHtml(o.order_number)} · ${statusLabel(o.status)}
        </button>
      `).join('')}
    `;
    recent.querySelectorAll('.js-pick').forEach((btn) =>
      btn.addEventListener('click', async () => {
        view.querySelector('#trackNum').value = btn.dataset.num;
        const { data } = await fetchOrderByNumber(btn.dataset.num);
        showOrder(data);
      })
    );
  }
}
