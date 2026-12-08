import { navigate } from '../lib/router.js';

export function renderNotFound(view) {
  view.innerHTML = `
    <div class="page container">
      <div class="empty-state">
        <div class="empty-state__icon">🔍</div>
        <h1 class="empty-state__title">Page not found</h1>
        <p class="empty-state__text">The page you're looking for doesn't exist or may have moved.</p>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="btn btn--primary js-back">‹ Go Back</button>
          <a href="/" class="btn btn--accent js-home">Back to Home</a>
        </div>
      </div>
    </div>
  `;
  view.querySelector('.js-back').addEventListener('click', () => {
    if (window.history.length > 1) window.history.back();
    else navigate('/');
  });
  view.querySelector('.js-home').addEventListener('click', (e) => { e.preventDefault(); navigate('/'); });
}
