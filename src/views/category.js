import { renderProductGrid, buildFilterSidebarHTML } from '../components/product-grid.js';
import { getCategories } from '../components/header.js';

export function renderCategory(view, ctx) {
  const { params } = ctx;
  const slug = params.slug;

  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title js-cat-title">Loading…</h1>
      <div class="products-layout">
        ${buildFilterSidebarHTML()}
        <div class="products-main">
          <div class="products-toolbar">
            <span class="js-result-count" style="color:var(--c-text-2);"></span>
            <div>
              <label class="form-label" style="display:inline;margin-right:8px;">Sort by:</label>
              <select class="form-select js-sort" style="width:auto;display:inline-block;">
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Best Rated</option>
                <option value="bestselling">Best Selling</option>
              </select>
            </div>
          </div>
          <div class="product-grid js-grid"></div>
          <div class="load-more-wrap"><button class="btn btn--primary js-load-more" hidden>Load More</button></div>
        </div>
      </div>
    </div>
  `;

  view.querySelector('.js-f-category').closest('.filters__group').style.display = 'none';

  const grid = view.querySelector('.js-grid');
  const countEl = view.querySelector('.js-result-count');
  const sortEl = view.querySelector('.js-sort');
  const loadMoreBtn = view.querySelector('.js-load-more');
  let offset = 0;
  const PAGE = 12;

  async function load(reset = true) {
    if (reset) offset = 0;
    const filters = { category: slug, sort: sortEl.value, limit: PAGE, offset };

    const min = view.querySelector('.js-f-min').value;
    const max = view.querySelector('.js-f-max').value;
    if (min !== '') filters.minPrice = Number(min);
    if (max !== '') filters.maxPrice = Number(max);
    const rating = view.querySelector('.js-f-rating:checked');
    if (rating && rating.value) filters.minRating = Number(rating.value);
    if (view.querySelector('.js-f-stock').checked) filters.inStock = true;
    if (view.querySelector('.js-f-deals').checked) filters.deals = '1';

    const { count } = await renderProductGrid(grid, filters);
    countEl.textContent = count ? `${count} result${count === 1 ? '' : 's'}` : '';
    loadMoreBtn.hidden = !count || offset + PAGE >= count;
  }

  getCategories().then((cats) => {
    const cat = cats.find((c) => c.slug === slug);
    view.querySelector('.js-cat-title').textContent = cat ? cat.name : 'Category';
  });

  view.querySelector('.js-f-apply').addEventListener('click', () => load());
  view.querySelectorAll('.js-f-rating').forEach((el) => el.addEventListener('change', () => load()));
  view.querySelector('.js-f-clear').addEventListener('click', () => {
    view.querySelector('.js-f-min').value = '';
    view.querySelector('.js-f-max').value = '';
    view.querySelectorAll('.js-f-rating').forEach((r) => (r.checked = r.value === ''));
    view.querySelector('.js-f-stock').checked = false;
    view.querySelector('.js-f-deals').checked = false;
    sortEl.value = 'newest';
    load();
  });
  sortEl.addEventListener('change', () => load());
  loadMoreBtn.addEventListener('click', () => { offset += PAGE; load(false); });

  load();
}
