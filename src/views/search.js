import { supabase } from '../lib/supabase.js';
import { renderProductGrid } from '../components/product-grid.js';

export function renderSearch(view, ctx) {
  const { query } = ctx;
  const q = query.q || '';
  const category = query.category || '';

  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">Search results for "${escapeQuote(q)}"</h1>
      <div class="product-grid js-grid"></div>
      <div class="js-no-results"></div>
    </div>
  `;

  const grid = view.querySelector('.js-grid');

  (async () => {
    if (!q) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <div class="empty-state__icon">🔍</div>
          <div class="empty-state__title">No search term</div>
          <p class="empty-state__text">Use the search bar above to find products.</p>
        </div>`;
      return;
    }

    let queryBuilder = supabase
      .from('products')
      .select('*, categories(slug,name), brands(slug,name), product_inventory(stock_quantity)')
      .or(`name.ilike.%${q}%,description.ilike.%${q}%`);

    if (category) {
      const { data: cat } = await supabase.from('categories').select('id').eq('slug', category).maybeSingle();
      if (cat) queryBuilder = queryBuilder.eq('category_id', cat.id);
    }

    const { data, error } = await queryBuilder.limit(48);
    if (error || !data || !data.length) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column:1/-1;">
          <div class="empty-state__icon">🔍</div>
          <div class="empty-state__title">No results found</div>
          <p class="empty-state__text">We couldn't find anything matching "${escapeQuote(q)}". Try different keywords.</p>
        </div>`;
      return;
    }
    grid.innerHTML = '';
    for (const p of data) {
      const flat = { ...p, category: p.categories, brand: p.brands, stock_quantity: p.product_inventory?.[0]?.stock_quantity ?? 0 };
      grid.appendChild(await renderProductCard(flat));
    }
  })();
}

function escapeQuote(s) {
  return String(s).replace(/</g, '&lt;').replace(/"/g, '&quot;');
}
