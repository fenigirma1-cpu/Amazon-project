const faqs = [
  ['How do I place an order?', 'Browse products, add items to your cart, then go to checkout. Follow the steps to enter your address, choose a delivery method, and confirm your order.'],
  ['What payment methods are available?', 'This demo store supports Cash on Delivery and a clearly-labeled simulated card payment. No real money is ever charged.'],
  ['How can I track my order?', 'Go to "Your Orders" to see the status of every order, or use the Track Order page with your order number.'],
  ['Can I cancel an order?', 'Orders can be cancelled while their status is still "Pending". Once processing begins, the option is no longer available.'],
  ['How do reviews work?', 'You can rate products from 1 to 5 stars and leave a written review. Reviews from customers who purchased the item are marked "Verified Purchase".'],
  ['How do I reset my password?', 'Use the "Forgot password" link on the sign-in page and follow the emailed instructions.'],
  ['Is shipping free?', 'Shipping is free on orders over $35. Below that, a flat $4.99 shipping fee applies at checkout.'],
  ['Can I return an item?', 'Demo policy: items can be returned within 30 days of delivery. Visit Contact Us to start a return.'],
];

export function renderFaq(view) {
  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">Help & FAQ</h1>
      <div style="max-width:760px;">
        ${faqs.map(([q, a]) => `
          <details class="faq-item" style="background:var(--c-surface);border:1px solid var(--c-border);border-radius:var(--radius);margin-bottom:10px;overflow:hidden;">
            <summary style="padding:14px 18px;font-weight:600;cursor:pointer;">${q}</summary>
            <div style="padding:0 18px 14px;color:var(--c-text-2);">${a}</div>
          </details>
        `).join('')}
      </div>
    </div>
  `;
}
