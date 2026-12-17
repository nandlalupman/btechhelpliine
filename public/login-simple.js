(() => {
  const form = document.getElementById('login-form');
  if (!form) return;
  const status = document.getElementById('login-status'), submit = document.getElementById('login-submit');
  const email = document.getElementById('email'), password = document.getElementById('password');
  const next = window.BtechSession.safeNext(new URLSearchParams(location.search).get('next'));
  const query = next ? '?next=' + encodeURIComponent(next) : '';
  const verify = document.getElementById('verify-link');
  verify.href = '/verify-email/' + query;
  document.getElementById('register-link').href = '/register' + query;
  let busy = false;
  const show = (message, error = false) => { status.hidden = false; status.textContent = message; status.classList.toggle('error', error); };
  const redirect = user => location.replace(next || window.BtechSession.destination(user.role));
  const toggle = document.getElementById('toggle-password');
  toggle.addEventListener('click', () => { const visible = password.type === 'password'; password.type = visible ? 'text' : 'password'; toggle.textContent = visible ? 'Hide' : 'Show'; toggle.setAttribute('aria-pressed', String(visible)); });
  password.addEventListener('keyup', event => { document.getElementById('caps-lock').hidden = !event.getModifierState?.('CapsLock'); });
  password.addEventListener('blur', () => { document.getElementById('caps-lock').hidden = true; });
  verify.addEventListener('click', () => { try { sessionStorage.setItem('verification-email', email.value.trim()); } catch {} });
  if (window.BtechSession.read('token')) window.BtechSession.validate(API_URL).then(user => { if (user && !busy) redirect(user); }).catch(error => show(error.message, true));
  const params = new URLSearchParams(location.search);
  if (params.get('reset') === 'true') show('Password reset. Log in with your new password.');
  if (params.get('verified') === 'true') show('Email verified. You can log in now.');
  if (params.get('verified') === 'false') show('Verification link expired. Use the verification link below to request a new code.', true);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !form.reportValidity()) return;
    busy = true; submit.disabled = true; submit.textContent = 'Logging in…';
    show('Checking your account…');
    try {
      const response = await fetch(API_URL + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.value.trim().toLowerCase(), password: password.value }), signal: AbortSignal.timeout(20000) });
      const data = await response.json();
      if (data.unverified) {
        try { sessionStorage.setItem('verification-email', data.email || email.value.trim()); } catch {}
        location.assign(verify.href); return;
      }
      if (!response.ok || !data.success) throw new Error(response.status === 429 ? 'Too many attempts. Please wait and try again.' : data.error || 'Could not log in. Please try again.');
      try { for (const [key, value] of Object.entries({ token: data.token, role: data.user.role, userName: data.user.name, userEmail: data.user.email })) localStorage.setItem(key, value); }
      catch { window.BtechSession.clear(); throw new Error('Browser storage is unavailable. Allow site storage to stay logged in. You can still request counselling without an account.'); }
      redirect(data.user);
    } catch (error) {
      show(error.name === 'TimeoutError' || error instanceof TypeError ? 'Connection interrupted. Please retry, or use free counselling without an account.' : error.message, true);
    } finally { busy = false; submit.disabled = false; submit.textContent = 'Log in'; }
  });
})();
