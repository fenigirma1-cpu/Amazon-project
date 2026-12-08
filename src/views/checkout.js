import { getCart, createOrder } from '../lib/api.js';
import { formatPrice, escapeHtml } from '../lib/format.js';
import { navigate } from '../lib/router.js';
import { getState } from '../lib/store.js';
import { supabase } from '../lib/supabase.js';
import { showToast } from '../lib/toast.js';

const STEPS = ['Address', 'Delivery', 'Payment', 'Review'];

export async function renderCheckout(view) {
  const state = getState();
  if (!state.user) {
    showToast('Please sign in to checkout', 'info');
    navigate('/login');
    return;
  }

  const cart = await getCart();
  if (!cart.items.length) {
    view.innerHTML = `
      <div class="page container">
        <div class="empty-state">
          <div class="empty-state__icon">🛒</div>
          <div class="empty-state__title">Nothing to check out</div>
          <p class="empty-state__text">Your cart is empty.</p>
          <a href="/products" class="btn btn--accent js-shop">Shop Now</a>
        </div>
      </div>`;
    view.querySelector('.js-shop').addEventListener('click', (e) => { e.preventDefault(); navigate('/products'); });
    return;
  }

  let step = 0;
  let selectedAddress = null;
  let deliveryMethod = 'standard';
  let paymentMethod = 'cod';

  const subtotal = cart.items.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0);
  const shippingCost = deliveryMethod === 'express' ? 9.99 : subtotal >= 35 ? 0 : 4.99;
  const total = () => subtotal + (deliveryMethod === 'express' ? 9.99 : subtotal >= 35 ? 0 : 4.99);

  // Load saved addresses
  const { data: addresses } = await supabase
    .from('user_addresses')
    .select('*')
    .eq('user_id', state.user.id)
    .order('is_default', { ascending: false });

  view.innerHTML = `
    <div class="page container checkout-page">
      <h1 class="page__title">Checkout</h1>
      <div class="checkout-steps js-steps">
        ${STEPS.map((s, i) => `<div class="checkout-step ${i === 0 ? 'is-active' : ''}" data-step="${i}"><span class="checkout-step__num">${i + 1}</span>${s}</div>`).join('')}
      </div>
      <div class="checkout-layout">
        <div class="checkout-main js-checkout-main"></div>
        <aside class="checkout-summary">
          <h3>Order Summary</h3>
          <div class="checkout-summary__items js-summary-items"></div>
          <div class="cart-summary__row"><span>Subtotal</span><span class="js-sum-sub">${formatPrice(subtotal)}</span></div>
          <div class="cart-summary__row"><span>Shipping</span><span class="js-sum-ship">${formatPrice(shippingCost)}</span></div>
          <div class="cart-summary__row cart-summary__row--total"><span>Total</span><span class="js-sum-total">${formatPrice(total())}</span></div>
        </aside>
      </div>
    </div>
  `;

  const main = view.querySelector('.js-checkout-main');
  const summaryItems = view.querySelector('.js-summary-items');
  summaryItems.innerHTML = cart.items.map((i) => `
    <div class="checkout-summary__item">
      <img src="${escapeHtml(i.product.image_url)}" alt="" />
      <div>
        <div>${escapeHtml(i.product.name.slice(0, 40))}</div>
        <div style="color:var(--c-text-2);">Qty ${i.quantity} × ${formatPrice(i.product.price)}</div>
      </div>
    </div>
  `).join('');

  function updateSummary() {
    const ship = deliveryMethod === 'express' ? 9.99 : subtotal >= 35 ? 0 : 4.99;
    view.querySelector('.js-sum-ship').textContent = ship === 0 ? 'FREE' : formatPrice(ship);
    view.querySelector('.js-sum-total').textContent = formatPrice(subtotal + ship);
  }

  function setStep(n) {
    step = n;
    view.querySelectorAll('.checkout-step').forEach((el, i) => {
      el.classList.toggle('is-active', i === n);
      el.classList.toggle('is-done', i < n);
    });
    renderStep();
  }

  function renderStep() {
    if (step === 0) renderAddressStep();
    else if (step === 1) renderDeliveryStep();
    else if (step === 2) renderPaymentStep();
    else renderReviewStep();
  }

  function renderAddressStep() {
    main.innerHTML = `
      <h2>Delivery Address</h2>
      ${addresses && addresses.length ? `
        <div class="address-select">
          ${addresses.map((a, i) => `
            <label class="address-option">
              <input type="radio" name="addr" value="${a.id}" ${i === 0 ? 'checked' : ''} />
              <div>
                <strong>${escapeHtml(a.full_name)}</strong>
                <div style="color:var(--c-text-2);font-size:13px;">
                  ${escapeHtml(a.line1)}${a.line2 ? ', ' + escapeHtml(a.line2) : ''}, ${escapeHtml(a.city)}, ${escapeHtml(a.state)} ${escapeHtml(a.postal_code)}
                </div>
              </div>
            </label>
          `).join('')}
        </div>
        <button class="btn btn--primary js-use-new">Use a new address</button>
      ` : ''}
      <form class="js-addr-form ${addresses && addresses.length ? 'is-hidden' : ''}">
        <div class="form-row">
          <div class="form-group"><label class="form-label">Full name</label><input class="form-input js-c-name" required value="${escapeHtml(state.profile?.full_name || '')}" /></div>
          <div class="form-group"><label class="form-label">Phone</label><input class="form-input js-c-phone" required value="${escapeHtml(state.profile?.phone || '')}" /></div>
        </div>
        <div class="form-group"><label class="form-label">Address line 1</label><input class="form-input js-c-line1" required /></div>
        <div class="form-group"><label class="form-label">Address line 2 (optional)</label><input class="form-input js-c-line2" /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">City</label><input class="form-input js-c-city" required /></div>
          <div class="form-group"><label class="form-label">State</label><input class="form-input js-c-state" required /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">ZIP</label><input class="form-input js-c-zip" required /></div>
          <div class="form-group"><label class="form-label">Country</label><input class="form-input js-c-country" value="United States" /></div>
        </div>
        <label style="display:flex;gap:8px;align-items:center;margin-bottom:14px;">
          <input type="checkbox" class="js-save-addr" ${addresses && addresses.length ? '' : 'checked'} /> Save this address for future orders
        </label>
        <button type="submit" class="btn btn--accent">Continue to Delivery</button>
      </form>
    `;

    const form = main.querySelector('.js-addr-form');

    if (addresses && addresses.length) {
      main.querySelectorAll('input[name="addr"]').forEach((radio) =>
        radio.addEventListener('change', () => { form.classList.add('is-hidden'); })
      );
      main.querySelector('.js-use-new').addEventListener('click', (e) => {
        e.preventDefault();
        form.classList.remove('is-hidden');
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const useExisting = !form.classList.contains('is-hidden') && addresses && addresses.length;
      if (useExisting) {
        const selected = main.querySelector('input[name="addr"]:checked');
        selectedAddress = addresses.find((a) => a.id === selected.value);
      } else {
        const val = (cls) => form.querySelector(cls).value.trim();
        selectedAddress = {
          full_name: val('.js-c-name'),
          phone: val('.js-c-phone'),
          line1: val('.js-c-line1'),
          line2: val('.js-c-line2'),
          city: val('.js-c-city'),
          state: val('.js-c-state'),
          postal_code: val('.js-c-zip'),
          country: val('.js-c-country') || 'United States',
        };
        if (!selectedAddress.full_name || !selectedAddress.line1 || !selectedAddress.city) {
          showToast('Please complete the address form', 'error');
          return;
        }
        if (form.querySelector('.js-save-addr').checked) {
          const { error } = await supabase.from('user_addresses').insert({
            user_id: state.user.id, ...selectedAddress,
          });
          if (error) console.warn('Could not save address', error);
        }
      }
      setStep(1);
    });
  }

  function renderDeliveryStep() {
    main.innerHTML = `
      <h2>Delivery Method</h2>
      <div class="delivery-options">
        <label class="delivery-option">
          <input type="radio" name="delivery" value="standard" checked />
          <div>
            <strong>Standard Delivery (4-5 business days)</strong>
            <div style="color:var(--c-text-2);font-size:13px;">${subtotal >= 35 ? 'FREE' : formatPrice(4.99)} · Arrives ${arrivalDate(5)}</div>
          </div>
        </label>
        <label class="delivery-option">
          <input type="radio" name="delivery" value="express" />
          <div>
            <strong>Express Delivery (1-2 business days)</strong>
            <div style="color:var(--c-text-2);font-size:13px;">${formatPrice(9.99)} · Arrives ${arrivalDate(2)}</div>
          </div>
        </label>
      </div>
      <div class="checkout-nav">
        <button class="btn js-back">Back</button>
        <button class="btn btn--accent js-continue">Continue to Payment</button>
      </div>
    `;
    main.querySelector('.js-back').addEventListener('click', () => setStep(0));
    main.querySelectorAll('input[name="delivery"]').forEach((r) =>
      r.addEventListener('change', () => {
        deliveryMethod = r.value;
        updateSummary();
      })
    );
    main.querySelector('.js-continue').addEventListener('click', () => setStep(2));
  }

  function renderPaymentStep() {
    main.innerHTML = `
      <h2>Payment Method</h2>
      <div class="demo-note">This is a <strong>demo payment simulation</strong>. No real money will be charged. Do not enter real card details.</div>
      <div class="delivery-options">
        <label class="delivery-option">
          <input type="radio" name="pay" value="cod" checked />
          <div><strong>Cash on Delivery</strong><div style="color:var(--c-text-2);font-size:13px;">Pay when your order arrives</div></div>
        </label>
        <label class="delivery-option">
          <input type="radio" name="pay" value="card" />
          <div><strong>Card Payment (Simulated)</strong><div style="color:var(--c-text-2);font-size:13px;">Demo card payment — nothing is charged</div></div>
        </label>
        <label class="delivery-option">
          <input type="radio" name="pay" value="wallet" />
          <div><strong>Online Wallet (Simulated)</strong><div style="color:var(--c-text-2);font-size:13px;">Demo wallet payment — nothing is charged</div></div>
        </label>
      </div>
      <form class="js-card-form is-hidden">
        <div class="form-group"><label class="form-label">Card number (demo)</label><input class="form-input" value="4242 4242 4242 4242" readonly /></div>
        <div class="form-row">
          <div class="form-group"><label class="form-label">Expiry (demo)</label><input class="form-input" value="12/29" readonly /></div>
          <div class="form-group"><label class="form-label">CVC (demo)</label><input class="form-input" value="123" readonly /></div>
        </div>
      </form>
      <div class="checkout-nav">
        <button class="btn js-back">Back</button>
        <button class="btn btn--accent js-continue">Review Order</button>
      </div>
    `;
    main.querySelector('.js-back').addEventListener('click', () => setStep(1));
    main.querySelectorAll('input[name="pay"]').forEach((r) =>
      r.addEventListener('change', () => {
        paymentMethod = r.value;
        main.querySelector('.js-card-form').classList.toggle('is-hidden', r.value === 'cod');
      })
    );
    main.querySelector('.js-continue').addEventListener('click', () => setStep(3));
  }

  function renderReviewStep() {
    const payLabel = { cod: 'Cash on Delivery', card: 'Card Payment (Demo)', wallet: 'Online Wallet (Demo)' }[paymentMethod];
    const ship = deliveryMethod === 'express' ? 9.99 : subtotal >= 35 ? 0 : 4.99;
    main.innerHTML = `
      <h2>Review Your Order</h2>
      <div class="review-block"><h4>Deliver to</h4><p>${escapeHtml(selectedAddress.full_name)}<br/>${escapeHtml(selectedAddress.line1)}${selectedAddress.line2 ? ', ' + escapeHtml(selectedAddress.line2) : ''}<br/>${escapeHtml(selectedAddress.city)}, ${escapeHtml(selectedAddress.state)} ${escapeHtml(selectedAddress.postal_code)}</p></div>
      <div class="review-block"><h4>Delivery</h4><p>${deliveryMethod === 'express' ? 'Express (1-2 business days)' : 'Standard (4-5 business days)'} · ${ship === 0 ? 'FREE' : formatPrice(ship)}</p></div>
      <div class="review-block"><h4>Payment</h4><p>${payLabel}</p></div>
      <div class="review-block"><h4>Items (${cart.items.reduce((s, i) => s + i.quantity, 0)})</h4>
        ${cart.items.map((i) => `<p style="display:flex;justify-content:space-between;"><span>${escapeHtml(i.product.name.slice(0, 50))} × ${i.quantity}</span><span>${formatPrice(i.product.price * i.quantity)}</span></p>`).join('')}
      </div>
      <div class="review-block review-block--total"><h4>Order Total</h4><p><strong>${formatPrice(subtotal + ship)}</strong></p></div>
      <div class="checkout-nav">
        <button class="btn js-back">Back</button>
        <button class="btn btn--accent btn--lg js-place-order">Place Order</button>
      </div>
    `;
    main.querySelector('.js-back').addEventListener('click', () => setStep(2));
    main.querySelector('.js-place-order').addEventListener('click', placeOrder);
  }

  async function placeOrder() {
    const btn = main.querySelector('.js-place-order');
    btn.disabled = true;
    btn.textContent = 'Placing order…';

    const ship = deliveryMethod === 'express' ? 9.99 : subtotal >= 35 ? 0 : 4.99;
    const { data: order, error } = await createOrder({
      items: cart.items.map((i) => ({
        product_id: i.product_id,
        product_name: i.product.name,
        product_image: i.product.image_url,
        unit_price: i.product.price,
        quantity: i.quantity,
        line_total: i.product.price * i.quantity,
      })),
      subtotal,
      discount: 0,
      shipping: ship,
      total: subtotal + ship,
      paymentMethod: paymentMethod === 'cod' ? 'Cash on Delivery' : paymentMethod === 'card' ? 'Card (Demo)' : 'Wallet (Demo)',
      paymentStatus: paymentMethod === 'cod' ? 'unpaid' : 'paid',
      shippingAddress: selectedAddress,
      customerNote: null,
    });

    btn.disabled = false;
    btn.textContent = 'Place Order';

    if (error) {
      showToast('Could not place order. Please try again.', 'error');
      return;
    }

    showToast('Order placed successfully! (Demo)', 'success');
    navigate(`/orders/${order.id}`);
  }

  setStep(0);
}

function arrivalDate(days) {
  const d = new Date(Date.now() + days * 86400000);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}
