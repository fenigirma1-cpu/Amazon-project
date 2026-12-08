import { supabase } from '../lib/supabase.js';
import { navigate } from '../lib/router.js';
import { getState } from '../lib/store.js';
import { mergeGuestCartIntoUserCart } from '../lib/api.js';
import { showToast } from '../lib/toast.js';

export function renderRegister(view) {
  const state = getState();
  if (state.user) { navigate('/'); return; }

  view.innerHTML = `
    <div class="auth-wrap">
      <div class="auth-card">
        <h1 class="auth-card__title">Create account</h1>
        <div class="demo-note">Demo store: use any email — no verification needed and no real payments involved.</div>
        <form id="regForm" novalidate>
          <div class="form-group">
            <label class="form-label" for="rName">Your name</label>
            <input class="form-input" id="rName" type="text" autocomplete="name" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="rEmail">Email</label>
            <input class="form-input" id="rEmail" type="email" autocomplete="email" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="rPass">Password</label>
            <input class="form-input" id="rPass" type="password" autocomplete="new-password" required />
            <p class="form-error" id="passHint" hidden>At least 6 characters.</p>
          </div>
          <p class="form-error" id="regErr" hidden></p>
          <button type="submit" class="btn btn--accent btn--block btn--lg" id="regBtn">Create account</button>
        </form>
        <div class="auth-divider"></div>
        <p class="auth-card__alt">Already have an account? <a href="/login" class="js-login">Sign in</a></p>
      </div>
    </div>
  `;

  view.querySelector('.js-login').addEventListener('click', (e) => { e.preventDefault(); navigate('/login'); });

  const form = view.querySelector('#regForm');
  const errEl = view.querySelector('#regErr');
  const btn = view.querySelector('#regBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    const name = form.querySelector('#rName').value.trim();
    const email = form.querySelector('#rEmail').value.trim();
    const password = form.querySelector('#rPass').value;

    if (!name) { errEl.textContent = 'Please enter your name.'; errEl.hidden = false; return; }
    if (!email.includes('@')) { errEl.textContent = 'Please enter a valid email.'; errEl.hidden = false; return; }
    if (password.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; errEl.hidden = false; return; }

    btn.disabled = true;
    btn.textContent = 'Creating account…';
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: name } },
    });
    btn.disabled = false;
    btn.textContent = 'Create account';

    if (error) {
      errEl.textContent = error.message.includes('already registered')
        ? 'An account with this email already exists. Try signing in.'
        : error.message;
      errEl.hidden = false;
      return;
    }

    if (data?.user) {
      await supabase.from('profiles').upsert({ id: data.user.id, full_name: name });
    }
    await mergeGuestCartIntoUserCart();
    showToast('Account created. Welcome to ShopHaven!', 'success');
    navigate('/');
  });
}
