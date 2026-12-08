import { supabase } from '../lib/supabase.js';
import { getState, loadProfile } from '../lib/store.js';
import { navigate } from '../lib/router.js';
import { showToast } from '../lib/toast.js';
import { escapeHtml } from '../lib/format.js';

export function renderProfile(view) {
  const state = getState();
  if (!state.user) { navigate('/login'); return; }

  view.innerHTML = `
    <div class="page container">
      <h1 class="page__title">Your Account</h1>
      <div class="account-grid">
        <div class="account-tile js-tile" data-href="/orders">
          <div class="account-tile__icon">📦</div>
          <div><h3>Your Orders</h3><p>Track, return, or view past purchases</p></div>
        </div>
        <div class="account-tile js-tile" data-href="/wishlist">
          <div class="account-tile__icon">❤️</div>
          <div><h3>Your Wishlist</h3><p>Items you've saved for later</p></div>
        </div>
        <div class="account-tile">
          <div class="account-tile__icon">👤</div>
          <div><h3>Profile</h3><p id="profileEmail" style="color:var(--c-text-2);"></p></div>
        </div>
        <div class="account-tile js-tile" data-href="/track-order">
          <div class="account-tile__icon">🚚</div>
          <div><h3>Track Order</h3><p>Check delivery status by order number</p></div>
        </div>
      </div>

      <div class="profile-panels">
        <div class="profile-panel">
          <h2 class="profile-panel__title">Edit Profile</h2>
          <form id="profileForm">
            <div class="form-group">
              <label class="form-label" for="pName">Full name</label>
              <input class="form-input" id="pName" type="text" />
            </div>
            <div class="form-group">
              <label class="form-label" for="pPhone">Phone</label>
              <input class="form-input" id="pPhone" type="tel" />
            </div>
            <button type="submit" class="btn btn--accent">Save Profile</button>
          </form>
        </div>

        <div class="profile-panel">
          <h2 class="profile-panel__title">Change Password</h2>
          <form id="passForm">
            <div class="form-group">
              <label class="form-label" for="newPass">New password</label>
              <input class="form-input" id="newPass" type="password" minlength="6" required />
            </div>
            <button type="submit" class="btn btn--primary">Update Password</button>
          </form>
        </div>

        <div class="profile-panel">
          <h2 class="profile-panel__title">Sign Out</h2>
          <p style="color:var(--c-text-2);margin-bottom:14px;">End your session on this device.</p>
          <button class="btn btn--danger" id="signOutBtn">Sign Out</button>
        </div>
      </div>

      <div class="profile-panel" style="margin-top:24px;">
        <h2 class="profile-panel__title">Delivery Addresses</h2>
        <div id="addressList" class="address-list"></div>
        <form id="addrForm" style="margin-top:14px;">
          <h3 style="font-size:15px;margin-bottom:10px;">Add a new address</h3>
          <div class="form-row">
            <div class="form-group"><label class="form-label">Full name</label><input class="form-input js-a-name" required /></div>
            <div class="form-group"><label class="form-label">Phone</label><input class="form-input js-a-phone" required /></div>
          </div>
          <div class="form-group"><label class="form-label">Address line 1</label><input class="form-input js-a-line1" required /></div>
          <div class="form-group"><label class="form-label">Address line 2 (optional)</label><input class="form-input js-a-line2" /></div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">City</label><input class="form-input js-a-city" required /></div>
            <div class="form-group"><label class="form-label">State</label><input class="form-input js-a-state" required /></div>
          </div>
          <div class="form-row">
            <div class="form-group"><label class="form-label">ZIP / Postal code</label><input class="form-input js-a-zip" required /></div>
            <div class="form-group"><label class="form-label">Country</label><input class="form-input js-a-country" value="United States" /></div>
          </div>
          <button type="submit" class="btn btn--accent">Add Address</button>
        </form>
      </div>
    </div>
  `;

  // Tiles
  view.querySelectorAll('.js-tile[data-href]').forEach((tile) =>
    tile.addEventListener('click', () => navigate(tile.dataset.href))
  );

  // Profile info
  view.querySelector('#profileEmail').textContent = state.user.email;
  view.querySelector('#pName').value = state.profile?.full_name || '';
  view.querySelector('#pPhone').value = state.profile?.phone || '';

  view.querySelector('#profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const full_name = view.querySelector('#pName').value.trim();
    const phone = view.querySelector('#pPhone').value.trim();
    const { error } = await supabase
      .from('profiles')
      .update({ full_name, phone, updated_at: new Date().toISOString() })
      .eq('id', state.user.id);
    if (error) { showToast('Could not save profile', 'error'); return; }
    await loadProfile(state.user.id);
    showToast('Profile saved', 'success');
  });

  view.querySelector('#passForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = view.querySelector('#newPass').value;
    if (password.length < 6) { showToast('Password must be at least 6 characters', 'error'); return; }
    const { error } = await supabase.auth.updateUser({ password });
    showToast(error ? error.message : 'Password updated', error ? 'error' : 'success');
    if (!error) e.target.reset();
  });

  view.querySelector('#signOutBtn').addEventListener('click', async () => {
    await supabase.auth.signOut();
    showToast('Signed out', 'info');
    navigate('/');
  });

  // Addresses
  const listEl = view.querySelector('#addressList');
  async function loadAddresses() {
    const { data: addrs } = await supabase
      .from('user_addresses')
      .select('*')
      .eq('user_id', state.user.id)
      .order('created_at', { ascending: false });
    if (!addrs || !addrs.length) {
      listEl.innerHTML = '<p style="color:var(--c-text-2);">No saved addresses yet. Add one below.</p>';
      return;
    }
    listEl.innerHTML = addrs.map((a) => `
      <div class="address-card">
        <div>
          <strong>${escapeHtml(a.full_name)}</strong>
          ${a.is_default ? '<span class="addr-badge">Default</span>' : ''}
          <div style="color:var(--c-text-2);font-size:13px;">
            ${escapeHtml(a.line1)}${a.line2 ? ', ' + escapeHtml(a.line2) : ''}<br/>
            ${escapeHtml(a.city)}, ${escapeHtml(a.state)} ${escapeHtml(a.postal_code)}<br/>
            ${escapeHtml(a.country)} · ${escapeHtml(a.phone)}
          </div>
        </div>
        <button class="btn btn--sm btn--danger js-del-addr" data-id="${a.id}">Delete</button>
      </div>
    `).join('');
    listEl.querySelectorAll('.js-del-addr').forEach((btn) =>
      btn.addEventListener('click', async () => {
        await supabase.from('user_addresses').delete().eq('id', btn.dataset.id);
        loadAddresses();
        showToast('Address removed', 'info');
      })
    );
  }

  view.querySelector('#addrForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const val = (cls) => form.querySelector(cls).value.trim();
    const payload = {
      user_id: state.user.id,
      full_name: val('.js-a-name'),
      phone: val('.js-a-phone'),
      line1: val('.js-a-line1'),
      line2: val('.js-a-line2') || null,
      city: val('.js-a-city'),
      state: val('.js-a-state'),
      postal_code: val('.js-a-zip'),
      country: val('.js-a-country') || 'United States',
    };
    if (!payload.full_name || !payload.line1 || !payload.city) {
      showToast('Please fill in the required fields', 'error');
      return;
    }
    const { error } = await supabase.from('user_addresses').insert(payload);
    if (error) { showToast('Could not save address', 'error'); return; }
    form.reset();
    form.querySelector('.js-a-country').value = 'United States';
    loadAddresses();
    showToast('Address added', 'success');
  });

  loadAddresses();
}
