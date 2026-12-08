import { renderHome } from '../views/home.js';
import { renderProducts } from '../views/products.js';
import { renderProductDetails } from '../views/product-details.js';
import { renderCategory } from '../views/category.js';
import { renderSearch } from '../views/search.js';
import { renderCart } from '../views/cart.js';
import { renderCheckout } from '../views/checkout.js';
import { renderWishlist } from '../views/wishlist.js';
import { renderLogin } from '../views/login.js';
import { renderRegister } from '../views/register.js';
import { renderProfile } from '../views/profile.js';
import { renderOrders } from '../views/orders.js';
import { renderOrderDetails } from '../views/order-details.js';
import { renderTrackOrder } from '../views/track-order.js';
import { renderAbout } from '../views/about.js';
import { renderContact } from '../views/contact.js';
import { renderFaq } from '../views/faq.js';
import { renderNotFound } from '../views/not-found.js';

const routes = [
  { path: '/', view: renderHome },
  { path: '/products', view: renderProducts },
  { path: '/product/:slug', view: renderProductDetails },
  { path: '/category/:slug', view: renderCategory },
  { path: '/search', view: renderSearch },
  { path: '/cart', view: renderCart },
  { path: '/checkout', view: renderCheckout },
  { path: '/wishlist', view: renderWishlist },
  { path: '/login', view: renderLogin },
  { path: '/register', view: renderRegister },
  { path: '/profile', view: renderProfile, protected: true },
  { path: '/orders', view: renderOrders, protected: true },
  { path: '/orders/:id', view: renderOrderDetails, protected: true },
  { path: '/track-order', view: renderTrackOrder },
  { path: '/about', view: renderAbout },
  { path: '/contact', view: renderContact },
  { path: '/faq', view: renderFaq },
];

let currentCleanup = null;

function matchRoute(path) {
  for (const route of routes) {
    const parts = route.path.split('/').filter(Boolean);
    const pathParts = path.split('/').filter(Boolean);
    if (parts.length !== pathParts.length) continue;
    let matched = true;
    const params = {};
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].startsWith(':')) {
        params[parts[i].slice(1)] = decodeURIComponent(pathParts[i]);
      } else if (parts[i] !== pathParts[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return { route, params };
  }
  return null;
}

export function navigate(path) {
  if (path === window.location.pathname + window.location.search) return;
  window.history.pushState({}, '', path);
  handleRouteChange();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function handleRouteChange() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const query = Object.fromEntries(new URLSearchParams(window.location.search));
  const match = matchRoute(path) || { route: { view: renderNotFound }, params: {} };

  const app = document.getElementById('app');
  if (currentCleanup) {
    try { currentCleanup(); } catch (e) { /* ignore */ }
    currentCleanup = null;
  }

  const main = document.createElement('main');
  main.id = 'view';
  app.innerHTML = '';
  app.appendChild(main);

  const result = match.route.view(main, { params: match.params, query, navigate });
  if (typeof result === 'function') currentCleanup = result;
}

window.addEventListener('popstate', handleRouteChange);

export function initRouter() {
  handleRouteChange();
}
