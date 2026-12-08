import { supabase, getOrCreateGuestToken } from './supabase.js';

// Minimal global store for cross-component reactive bits: auth state and
// cart/wishlist counts shown in the header. Components subscribe to changes.

const listeners = new Set();
let state = {
  user: null,
  profile: null,
  cartCount: 0,
  wishlistCount: 0,
  isLoadingAuth: true,
};

export function getState() {
  return state;
}

export function setState(patch) {
  state = { ...state, ...patch };
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export async function initStore() {
  const { data: { session } } = await supabase.auth.getSession();
  const user = session?.user ?? null;
  setState({ user, isLoadingAuth: false });
  if (user) {
    await Promise.all([loadProfile(user.id), loadCounts(user.id)]);
  } else {
    await loadGuestCartCount();
  }

  supabase.auth.onAuthStateChange((_event, session) => {
    (async () => {
      const user = session?.user ?? null;
      setState({ user });
      if (user) {
        await Promise.all([loadProfile(user.id), loadCounts(user.id)]);
      } else {
        setState({ profile: null, wishlistCount: 0 });
        await loadGuestCartCount();
      }
    })();
  });
}

export async function loadProfile(userId) {
  const { data } = await supabase
    .from('profiles')
    .select('id, full_name, phone, avatar_url, is_admin')
    .eq('id', userId)
    .maybeSingle();
  setState({ profile: data });
  return data;
}

export async function loadCounts(userId) {
  const [cartRes, wishRes] = await Promise.all([
    supabase
      .from('cart_items')
      .select('id, cart!inner(user_id)')
      .eq('cart.user_id', userId),
    supabase
      .from('wishlist_items')
      .select('id, wishlist!inner(user_id)')
      .eq('wishlist.user_id', userId),
  ]);
  setState({
    cartCount: cartRes.data?.length ?? 0,
    wishlistCount: wishRes.data?.length ?? 0,
  });
}

export async function loadGuestCartCount() {
  const token = getOrCreateGuestToken();
  const { data } = await supabase
    .from('cart_items')
    .select('id, cart!inner(session_token)')
    .eq('cart.session_token', token);
  setState({ cartCount: data?.length ?? 0 });
}

export async function refreshCartCount() {
  if (state.user) {
    await loadCounts(state.user.id);
  } else {
    await loadGuestCartCount();
  }
}
