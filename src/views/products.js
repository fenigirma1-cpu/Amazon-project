import { renderProductGrid, buildFilterSidebarHTML } from '../components/product-grid.js';
import { getCategories } from '../components/header.js';

export function renderProducts(view, ctx) {
  const { query } = ctx;
  const initialCategory = query.category || '';
  const initialBrand = query.brand || '';
  const initialDeals = query.deals === '1';

  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">${initialDeals ? "Today's Deals" : initialBrand ? 'Brand Products' : 'All Products'}</h1>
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
          <div class="product-grid js-grid">${''}</div>
          <div class="load-more-wrap"><button class="btn btn--primary js-load-more" hidden>Load More</button></div>
        </div>
      </div>
    </div>
  `;

  const grid = view.querySelector('.js-grid');
  const countEl = view.querySelector('.js-result-count');
  const sortEl = view.querySelector('.js-sort');
  const loadMoreBtn = view.querySelector('.js-load-more');
  let offset = 0;
  const PAGE = 12;

  async function load(reset = true) {
    if (reset) offset = 0;
    const filters = readFilters();
    filters.limit = PAGE;
    filters.offset = offset;
    const { count } = await renderProductGrid(grid, filters);
    countEl.textContent = count ? `${count} result${count === 1 ? '' : 's'}` : '';
    loadMoreBtn.hidden = !count || offset + PAGE >= count;
  }

  function readFilters() {
    const root = view;
    const f = {};
    if (initialBrand) f.brand = initialBrand;
    const cat = root.querySelector('.js-f-category').value;
    if (cat) f.category = cat;
    const min = root.querySelector('.js-f-min').value;
    const max = root.querySelector('.js-f-max').value;
    if (min !== '') f.minPrice = Number(min);
    if (max !== '') f.maxPrice = Number(max);
    const rating = root.querySelector('.js-f-rating:checked');
    if (rating && rating.value) f.minRating = Number(rating.value);
    if (root.querySelector('.js-f-stock').checked) f.inStock = true;
    if (root.querySelector('.js-f-deals').checked || initialDeals) f.deals = '1';
    f.sort = sortEl.value;
    return f;
  }

  // Populate category select
  getCategories().then((cats) => {
    const select = view.querySelector('.js-f-category');
    cats.forEach((c) => {
      const opt = document.createElement('option');
      opt.value = c.slug;
      opt.textContent = c.name;
      if (c.slug === initialCategory) opt.selected = true;
      select.appendChild(opt);
    });
    load();
  });

  view.querySelector('.js-f-apply').addEventListener('click', () => load());
  view.querySelectorAll('.js-f-category, .js-f-rating').forEach((el) =>
    el.addEventListener('change', () => load())
  );
  view.querySelector('.js-f-clear').addEventListener('click', () => {
    view.querySelector('.js-f-category').value = '';
    view.querySelector('.js-f-min').value = '';
    view.querySelector('.js-f-max').value = '';
    view.querySelectorAll('.js-f-rating').forEach((r) => (r.checked = r.value === ''));
    view.querySelector('.js-f-stock').checked = false;
    view.querySelector('.js-f-deals').checked = false;
    sortEl.value = 'newest';
    load();
  });
  sortEl.addEventListener('change', () => load());
  loadMoreBtn.addEventListener('click', () => {
    offset += PAGE;
    load(false);
  });

  if (initialDeals) view.querySelector('.js-f-deals').checked = true;
}
