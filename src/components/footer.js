import { navigate } from '../lib/router.js';
import { escapeHtml } from '../lib/format.js';

export function renderFooter() {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="footer__back-to-top" id="backToTop">
      <a href="#top">Back to top</a>
    </div>
    <div class="footer__main">
      <div class="footer__col">
        <h3>Get to Know Us</h3>
        <ul>
          <li><a href="/about" data-link>About ShopHaven</a></li>
          <li><a href="#" data-link>Careers</a></li>
          <li><a href="#" data-link>Press Releases</a></li>
          <li><a href="#" data-link>Sustainability</a></li>
        </ul>
      </div>
      <div class="footer__col">
        <h3>Make Money with Us</h3>
        <ul>
          <li><a href="#" data-link>Sell on ShopHaven</a></li>
          <li><a href="#" data-link>Become an Affiliate</a></li>
          <li><a href="#" data-link>Advertise Your Products</a></li>
          <li><a href="#" data-link>Self-Publish with Us</a></li>
        </ul>
      </div>
      <div class="footer__col">
        <h3>Let Us Help You</h3>
        <ul>
          <li><a href="/orders" data-link>Your Orders</a></li>
          <li><a href="/track-order" data-link>Track an Order</a></li>
          <li><a href="/faq" data-link>Help & FAQ</a></li>
          <li><a href="/contact" data-link>Contact Us</a></li>
          <li><a href="#" data-link>Returns & Replacements</a></li>
          <li><a href="#" data-link>Shipping Rates</a></li>
        </ul>
      </div>
      <div class="footer__col footer__col--news">
        <h3>Stay in the Loop</h3>
        <p class="footer__news-text">Subscribe for deals, new arrivals, and shopping tips.</p>
        <form class="footer__news-form" id="newsletterForm">
          <input type="email" placeholder="Your email address" aria-label="Email address" required />
          <button type="submit" class="btn btn--accent">Subscribe</button>
        </form>
        <p class="footer__news-success" id="newsSuccess" hidden>Thanks for subscribing!</p>
      </div>
    </div>
    <div class="footer__brand">
      <a href="/" class="footer__logo" data-link>ShopHaven</a>
      <span class="footer__copy">© ${new Date().getFullYear()} ShopHaven. All rights reserved.</span>
    </div>
  `;

  footer.querySelectorAll('[data-link]').forEach((a) =>
    a.addEventListener('click', (e) => {
      const href = a.getAttribute('href');
      if (!href || href === '#' || href.startsWith('http')) return;
      e.preventDefault();
      navigate(href);
    })
  );

  const form = footer.querySelector('#newsletterForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    footer.querySelector('#newsSuccess').hidden = false;
    form.reset();
    setTimeout(() => (footer.querySelector('#newsSuccess').hidden = true), 4000);
  });

  footer.querySelector('#backToTop').addEventListener('click', () =>
    window.scrollTo({ top: 0, behavior: 'smooth' })
  );

  return footer;
}
