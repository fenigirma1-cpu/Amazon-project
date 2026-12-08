import { supabase } from '../lib/supabase.js';
import { navigate } from '../lib/router.js';
import { getState } from '../lib/store.js';
import { mergeGuestCartIntoUserCart } from '../lib/api.js';
import { showToast } from '../lib/toast.js';

export function renderLogin(view) {
  const state = getState();
  if (state.user) { navigate('/'); return; }

  view.innerHTML = `
    <div class="auth-wrap">
      <div class="auth-card">
        <h1 class="auth-card__title">Sign in</h1>
        <div class="demo-note">Demo store: create an account with any email to test the full shopping flow. No real payments involved.</div>
        <form id="loginForm" novalidate>
          <div class="form-group">
            <label class="form-label" for="lEmail">Email</label>
            <input class="form-input" id="lEmail" type="email" autocomplete="email" required />
          </div>
          <div class="form-group">
            <label class="form-label" for="lPass">Password</label>
            <input class="form-input" id="lPass" type="password" autocomplete="current-password" required />
          </div>
          <p class="form-error" id="loginErr" hidden></p>
          <button type="submit" class="btn btn--accent btn--block btn--lg" id="loginBtn">Sign in</button>
        </form>
        <div class="auth-divider"></div>
        <p class="auth-card__alt">New to ShopHaven? <a href="/register" class="js-reg">Create an account</a></p>
        <p class="auth-card__alt"><a href="#" id="forgotLink">Forgot your password?</a></p>
        <div id="forgotBox" hidden>
          <div class="auth-divider"></div>
          <p style="font-size:13px;margin-bottom:10px;">Enter your email and we'll send a reset link.</p>
          <div class="form-group">
            <input class="form-input" id="fEmail" type="email" placeholder="you@example.com" />
          </div>
          <button class="btn btn--primary btn--block" id="forgotBtn">Send reset link</button>
        </div>
      </div>
    </div>
  `;

  view.querySelector('.js-reg').addEventListener('click', (e) => { e.preventDefault(); navigate('/register'); });

  const form = view.querySelector('#loginForm');
  const errEl = view.querySelector('#loginErr');
  const btn = view.querySelector('#loginBtn');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    const email = form.querySelector('#lEmail').value.trim();
    const password = form.querySelector('#lPass').value;
    if (!email.includes('@') || password.length < 6) {
      errEl.textContent = 'Please enter a valid email and password (min 6 characters).';
      errEl.hidden = false;
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Signing in…';
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    btn.textContent = 'Sign in';
    if (error) {
      errEl.textContent = error.message === 'Invalid login credentials'
        ? 'Incorrect email or password. Please try again.'
        : error.message;
      errEl.hidden = false;
      return;
    }
    await mergeGuestCartIntoUserCart();
    showToast('Welcome back!', 'success');
    navigate('/');
  });

  view.querySelector('#forgotLink').addEventListener('click', (e) => {
    e.preventDefault();
    view.querySelector('#forgotBox').hidden = !view.querySelector('#forgotBox').hidden;
  });

  view.querySelector('#forgotBtn').addEventListener('click', async () => {
    const email = view.querySelector('#fEmail').value.trim();
    if (!email.includes('@')) { showToast('Enter a valid email', 'error'); return; }
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    showToast(error ? error.message : 'Reset email sent (check your inbox)', error ? 'error' : 'success');
  });
}
