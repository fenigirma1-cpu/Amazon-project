import { fetchProducts } from '../lib/api.js';
import { renderProductCard } from '../components/product-card.js';

export function productSkeletons(n) {
  return Array.from({ length: n }, () => '<div class="skeleton skeleton-card"></div>').join('');
}

export async function renderProductGrid(gridEl, filters) {
  gridEl.innerHTML = productSkeletons(8);
  const { data, count, error } = await fetchProducts(filters);
  if (error) {
    gridEl.innerHTML = `<p class="empty-state">Something went wrong loading products. Please try again.</p>`;
    return { count: 0 };
  }
  if (!data.length) {
    gridEl.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-state__icon">🔍</div>
        <div class="empty-state__title">No products found</div>
        <p class="empty-state__text">Try adjusting your filters or search terms.</p>
      </div>`;
    return { count: 0 };
  }
  gridEl.innerHTML = '';
  for (const p of data) {
    gridEl.appendChild(await renderProductCard(p));
  }
  return { count };
}

export function buildFilterSidebarHTML() {
  return `
    <aside class="filters">
      <div class="filters__group">
        <h3>Category</h3>
        <select class="form-select js-f-category"><option value="">All Categories</option></select>
      </div>
      <div class="filters__group">
        <h3>Price Range</h3>
        <div class="filters__price">
          <input type="number" class="form-input js-f-min" placeholder="Min" min="0" />
          <span>–</span>
          <input type="number" class="form-input js-f-max" placeholder="Max" min="0" />
        </div>
      </div>
      <div class="filters__group">
        <h3>Customer Rating</h3>
        ${[['4', '★ 4 & up'], ['3', '★ 3 & up'], ['2', '★ 2 & up']].map(([v, l]) => `
          <label class="filters__radio"><input type="radio" name="rating" value="${v}" class="js-f-rating" /> ${l}</label>
        `).join('')}
        <label class="filters__radio"><input type="radio" name="rating" value="" checked class="js-f-rating" /> Any rating</label>
      </div>
      <div class="filters__group">
        <h3>Availability</h3>
        <label class="filters__radio"><input type="checkbox" class="js-f-stock" /> In stock only</label>
      </div>
      <div class="filters__group">
        <h3>Discount</h3>
        <label class="filters__radio"><input type="checkbox" class="js-f-deals" /> On sale only</label>
      </div>
      <button class="btn btn--accent btn--block js-f-apply">Apply Filters</button>
      <button class="btn btn--block js-f-clear" style="margin-top:8px;">Clear Filters</button>
    </aside>
  `;
}
