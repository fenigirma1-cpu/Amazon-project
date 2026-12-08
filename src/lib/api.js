import { supabase, getOrCreateGuestToken } from './supabase.js';
import { getState, refreshCartCount, loadCounts } from './store.js';

// ============================================================
// CART
// ============================================================

export async function getCart() {
  const state = getState();
  let cartFilter;
  if (state.user) {
    cartFilter = { user_id: state.user.id };
  } else {
    cartFilter = { session_token: getOrCreateGuestToken() };
  }

  // Find existing cart
  const { data: cart } = await supabase
    .from('carts')
    .select('id')
    .match(cartFilter)
    .maybeSingle();

  if (!cart) {
    return { id: null, items: [] };
  }

  const { data: items } = await supabase
    .from('cart_items')
    .select('id, quantity, product_id, products(id, name, slug, price, original_price, image_url, sku)')
    .eq('cart_id', cart.id);

  const enriched = (items || []).map((it) => ({
    id: it.id,
    quantity: it.quantity,
    product_id: it.product_id,
    product: it.products,
  }));

  return { id: cart.id, items: enriched };
}

async function ensureCartId() {
  const state = getState();
  if (state.user) {
    const { data: existing } = await supabase
      .from('carts')
      .select('id')
      .eq('user_id', state.user.id)
      .maybeSingle();
    if (existing) return existing.id;
    const { data: created, error } = await supabase
      .from('carts')
      .insert({ user_id: state.user.id })
      .select('id')
      .single();
    if (error) throw error;
    return created.id;
  } else {
    const token = getOrCreateGuestToken();
    const { data: existing } = await supabase
      .from('carts')
      .select('id')
      .eq('session_token', token)
      .maybeSingle();
    if (existing) return existing.id;
    const { data: created, error } = await supabase
      .from('carts')
      .insert({ session_token: token })
      .select('id')
      .single();
    if (error) throw error;
    return created.id;
  }
}

export async function addToCart(productId, quantity = 1) {
  try {
    const cartId = await ensureCartId();
    // Try to upsert; if product already in cart, increment quantity.
    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', cartId)
      .eq('product_id', productId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from('cart_items')
        .update({ quantity: existing.quantity + quantity })
        .eq('id', existing.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('cart_items')
        .insert({ cart_id: cartId, product_id: productId, quantity });
      if (error) throw error;
    }
    await refreshCartCount();
    return { error: null };
  } catch (error) {
    return { error };
  }
}

export async function updateCartItem(itemId, quantity) {
  if (quantity <= 0) return removeCartItem(itemId);
  const { error } = await supabase
    .from('cart_items')
    .update({ quantity })
    .eq('id', itemId);
  await refreshCartCount();
  return { error };
}

export async function removeCartItem(itemId) {
  const { error } = await supabase.from('cart_items').delete().eq('id', itemId);
  await refreshCartCount();
  return { error };
}

export async function clearCart(cartId) {
  const { error } = await supabase.from('cart_items').delete().eq('cart_id', cartId);
  await refreshCartCount();
  return { error };
}

// Merge guest cart into user cart on login.
export async function mergeGuestCartIntoUserCart() {
  const state = getState();
  if (!state.user) return;
  const token = getOrCreateGuestToken();
  const { data: guestCart } = await supabase
    .from('carts')
    .select('id')
    .eq('session_token', token)
    .maybeSingle();
  if (!guestCart) return;

  const { data: guestItems } = await supabase
    .from('cart_items')
    .select('product_id, quantity')
    .eq('cart_id', guestCart.id);
  if (!guestItems || !guestItems.length) return;

  const userCartId = await ensureCartId();
  for (const it of guestItems) {
    const { data: existing } = await supabase
      .from('cart_items')
      .select('id, quantity')
      .eq('cart_id', userCartId)
      .eq('product_id', it.product_id)
      .maybeSingle();
    if (existing) {
      await supabase
        .from('cart_items')
        .update({ quantity: existing.quantity + it.quantity })
        .eq('id', existing.id);
    } else {
      await supabase
        .from('cart_items')
        .insert({ cart_id: userCartId, product_id: it.product_id, quantity: it.quantity });
    }
  }
  // Remove guest cart after merge
  await supabase.from('carts').delete().eq('id', guestCart.id);
  localStorage.removeItem('shophaven_guest_token');
  await loadCounts(state.user.id);
}

// ============================================================
// WISHLIST
// ============================================================

async function ensureWishlistId() {
  const state = getState();
  if (!state.user) throw new Error('Auth required');
  const { data: existing } = await supabase
    .from('wishlists')
    .select('id')
    .eq('user_id', state.user.id)
    .maybeSingle();
  if (existing) return existing.id;
  const { data: created, error } = await supabase
    .from('wishlists')
    .insert({ user_id: state.user.id })
    .select('id')
    .single();
  if (error) throw error;
  return created.id;
}

export async function getWishlist() {
  const state = getState();
  if (!state.user) return { items: [] };
  const { data: wish } = await supabase
    .from('wishlists')
    .select('id')
    .eq('user_id', state.user.id)
    .maybeSingle();
  if (!wish) return { items: [] };
  const { data: items } = await supabase
    .from('wishlist_items')
    .select('id, product_id, products(id, name, slug, price, original_price, image_url, rating, review_count)')
    .eq('wishlist_id', wish.id);
  return { id: wish.id, items: items || [] };
}

export async function isInWishlist(productId) {
  const state = getState();
  if (!state.user) return false;
  const { data: wish } = await supabase
    .from('wishlists')
    .select('id')
    .eq('user_id', state.user.id)
    .maybeSingle();
  if (!wish) return false;
  const { data } = await supabase
    .from('wishlist_items')
    .select('id')
    .eq('wishlist_id', wish.id)
    .eq('product_id', productId)
    .maybeSingle();
  return !!data;
}

export async function toggleWishlist(productId) {
  const state = getState();
  if (!state.user) throw new Error('Auth required');
  const wishId = await ensureWishlistId();
  const { data: existing } = await supabase
    .from('wishlist_items')
    .select('id')
    .eq('wishlist_id', wishId)
    .eq('product_id', productId)
    .maybeSingle();
  if (existing) {
    await supabase.from('wishlist_items').delete().eq('id', existing.id);
    await loadCounts(state.user.id);
    return false;
  } else {
    await supabase
      .from('wishlist_items')
      .insert({ wishlist_id: wishId, product_id: productId });
    await loadCounts(state.user.id);
    return true;
  }
}

export async function removeFromWishlist(itemId) {
  const { error } = await supabase.from('wishlist_items').delete().eq('id', itemId);
  const state = getState();
  if (state.user) await loadCounts(state.user.id);
  return { error };
}

// ============================================================
// PRODUCTS / CATALOG QUERIES
// ============================================================

export async function fetchProducts({ category, brand, minPrice, maxPrice, minRating, deals, sort, search, limit, offset, flags } = {}) {
  let query = supabase.from('products').select(`
      id, name, slug, price, original_price, image_url, rating, review_count,
      is_featured, is_bestseller, is_trending, is_deal_of_day, category_id, brand_id,
      categories ( slug, name ), brands ( slug, name ),
      product_inventory ( stock_quantity )
    `, { count: 'exact' });

  if (category) query = query.eq('categories.slug', category);
  if (brand) query = query.eq('brands.slug', brand);
  if (minPrice != null) query = query.gte('price', minPrice);
  if (maxPrice != null) query = query.lte('price', maxPrice);
  if (minRating != null) query = query.gte('rating', minRating);
  if (deals === '1') query = query.not('original_price', 'is', null);
  if (search) query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);

  if (flags?.featured) query = query.eq('is_featured', true);
  if (flags?.bestseller) query = query.eq('is_bestseller', true);
  if (flags?.trending) query = query.eq('is_trending', true);
  if (flags?.dealOfDay) query = query.eq('is_deal_of_day', true);

  switch (sort) {
    case 'price-asc': query = query.order('price', { ascending: true }); break;
    case 'price-desc': query = query.order('price', { ascending: false }); break;
    case 'rating': query = query.order('rating', { ascending: false }); break;
    case 'newest': query = query.order('created_at', { ascending: false }); break;
    case 'bestselling': query = query.order('review_count', { ascending: false }); break;
    default: query = query.order('created_at', { ascending: false });
  }

  if (limit) query = query.limit(limit);
  if (offset) query = query.range(offset, offset + (limit || 24) - 1);

  const { data, error, count } = await query;
  if (error) return { data: [], error, count: 0 };
  const flattened = data.map((p) => ({
    ...p,
    category: p.categories,
    brand: p.brands,
    stock_quantity: p.product_inventory?.[0]?.stock_quantity ?? 0,
  }));
  return { data: flattened, error: null, count };
}

export async function fetchProductBySlug(slug) {
  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      categories ( slug, name ),
      brands ( slug, name ),
      product_images ( id, image_url, display_order ),
      product_inventory ( stock_quantity, low_stock_threshold ),
      reviews ( id, author_name, rating, title, body, is_verified, created_at )
    `)
    .eq('slug', slug)
    .maybeSingle();
  if (error || !data) return { data: null, error };
  return {
    data: {
      ...data,
      category: data.categories,
      brand: data.brands,
      images: data.product_images || [],
      inventory: data.product_inventory?.[0] || { stock_quantity: 0, low_stock_threshold: 5 },
      reviews: data.reviews || [],
    },
    error: null,
  };
}

export async function fetchRelatedProducts(product) {
  const { data } = await supabase
    .from('products')
    .select('id, name, slug, price, original_price, image_url, rating, review_count, product_inventory ( stock_quantity )')
    .eq('category_id', product.category_id)
    .neq('id', product.id)
    .limit(6);
  return (data || []).map((p) => ({
    ...p,
    stock_quantity: p.product_inventory?.[0]?.stock_quantity ?? 0,
  }));
}

// ============================================================
// ORDERS
// ============================================================

export async function createOrder(orderData) {
  const state = getState();
  if (!state.user) return { error: new Error('Auth required') };

  const orderNumber = 'SH-' + Date.now().toString(36).toUpperCase() + '-' + Math.floor(Math.random() * 1000).toString().padStart(3, '0');

  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      order_number: orderNumber,
      user_id: state.user.id,
      status: 'pending',
      subtotal: orderData.subtotal,
      discount: orderData.discount,
      shipping: orderData.shipping,
      total: orderData.total,
      currency: 'USD',
      payment_method: orderData.paymentMethod,
      payment_status: orderData.paymentStatus || 'unpaid',
      shipping_address: orderData.shippingAddress,
      customer_note: orderData.customerNote,
    })
    .select('id, order_number')
    .single();
  if (orderError) return { error: orderError };

  const items = orderData.items.map((it) => ({
    order_id: order.id,
    product_id: it.product_id,
    product_name: it.product_name,
    product_image: it.product_image,
    unit_price: it.unit_price,
    quantity: it.quantity,
    line_total: it.line_total,
  }));
  const { error: itemsError } = await supabase.from('order_items').insert(items);
  if (itemsError) return { error: itemsError };

  if (orderData.paymentMethod && orderData.paymentStatus === 'paid') {
    await supabase.from('payments').insert({
      order_id: order.id,
      method: orderData.paymentMethod,
      amount: orderData.total,
      status: 'paid',
      transaction_ref: 'SIM-' + Date.now().toString(36).toUpperCase(),
    });
  }

  // Clear cart after order
  const cart = await getCart();
  if (cart.id) await clearCart(cart.id);

  return { data: order, error: null };
}

export async function fetchOrders() {
  const state = getState();
  if (!state.user) return { data: [] };
  const { data, error } = await supabase
    .from('orders')
    .select('id, order_number, status, total, payment_method, payment_status, placed_at, shipping_address')
    .eq('user_id', state.user.id)
    .order('placed_at', { ascending: false });
  return { data: data || [], error };
}

export async function fetchOrderById(orderId) {
  const state = getState();
  if (!state.user) return { data: null };
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items ( id, product_id, product_name, product_image, unit_price, quantity, line_total ),
      payments ( id, method, amount, status, transaction_ref, created_at )
    `)
    .eq('id', orderId)
    .eq('user_id', state.user.id)
    .maybeSingle();
  return { data, error };
}

export async function fetchOrderByNumber(orderNumber) {
  const state = getState();
  if (!state.user) return { data: null };
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items ( id, product_id, product_name, product_image, unit_price, quantity, line_total ),
      payments ( id, method, amount, status, transaction_ref, created_at )
    `)
    .eq('order_number', orderNumber)
    .eq('user_id', state.user.id)
    .maybeSingle();
  return { data, error };
}

export async function cancelOrder(orderId) {
  const state = getState();
  if (!state.user) return { error: new Error('Auth required') };
  const { data, error } = await supabase
    .from('orders')
    .update({ status: 'cancelled', updated_at: new Date().toISOString() })
    .eq('id', orderId)
    .eq('user_id', state.user.id)
    .eq('status', 'pending')
    .select('id')
    .maybeSingle();
  return { data, error };
}
