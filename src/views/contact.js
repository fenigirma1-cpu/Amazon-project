import { showToast } from '../lib/toast.js';

export function renderContact(view) {
  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">Contact Us</h1>
      <div style="max-width:560px;background:var(--c-surface);padding:28px;border-radius:var(--radius);box-shadow:var(--shadow-sm);">
        <p style="margin-bottom:18px;color:var(--c-text-2);">Have a question about an order, a product, or your account? Send us a message and we'll get back to you within one business day.</p>
        <form id="contactForm" novalidate>
          <div class="form-group">
            <label class="form-label" for="cName">Full name</label>
            <input class="form-input" id="cName" type="text" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="cEmail">Email</label>
            <input class="form-input" id="cEmail" type="email" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="cMsg">Message</label>
            <textarea class="form-textarea" id="cMsg" rows="5" required></textarea>
          </div>
          <button type="submit" class="btn btn--accent btn--block">Send Message</button>
        </form>
        <p id="contactOk" hidden style="margin-top:14px;color:var(--c-success);font-weight:600;">Thanks! Your message has been sent (demo).</p>
      </div>
    </div>
  `;

  const form = view.querySelector('#contactForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = form.querySelector('#cName').value.trim();
    const email = form.querySelector('#cEmail').value.trim();
    const msg = form.querySelector('#cMsg').value.trim();
    if (!name || !email.includes('@') || !msg) {
      showToast('Please fill in all fields with a valid email.', 'error');
      return;
    }
    form.reset();
    view.querySelector('#contactOk').hidden = false;
    showToast('Message sent (demo)', 'success');
  });
}
