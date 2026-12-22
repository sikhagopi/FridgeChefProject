/**
 * FridgeChef Authentication Page Logic (login.html & register.html)
 */
const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

if (loginForm) {
  FC.renderNavbar('login');
  FC.renderFooter();
  if (FC.isLoggedIn()) {
    const user = FC.getUser();
    window.location.href = user.role === 'admin' ? 'admin.html' : 'dashboard.html';
  }

  const errorBox = document.getElementById('auth-error');
  const submitBtn = document.getElementById('login-btn');

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.remove('visible');

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) {
      errorBox.textContent = 'Please enter both your email address and password.';
      errorBox.classList.add('visible');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Signing in...';

    try {
      const data = await FC.request('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password })
      });
      FC.setSession(data.token, data.user);
      FC.toast(`Welcome back, ${data.user.full_name}!`, 'success');
      setTimeout(() => {
        window.location.href = data.user.role === 'admin' ? 'admin.html' : 'dashboard.html';
      }, 450);
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.add('visible');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Login to FridgeChef';
    }
  });
}

if (registerForm) {
  FC.renderNavbar('register');
  FC.renderFooter();
  if (FC.isLoggedIn()) {
    window.location.href = 'dashboard.html';
  }

  const errorBox = document.getElementById('auth-error');
  const submitBtn = document.getElementById('register-btn');

  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.remove('visible');

    const full_name = document.getElementById('full_name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const confirm_password = document.getElementById('confirm_password').value;

    if (full_name.length < 2) {
      errorBox.textContent = 'Full name must be at least 2 characters.';
      errorBox.classList.add('visible');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errorBox.textContent = 'Please enter a valid email address.';
      errorBox.classList.add('visible');
      return;
    }
    if (password.length < 6) {
      errorBox.textContent = 'Password must be at least 6 characters long.';
      errorBox.classList.add('visible');
      return;
    }
    if (password !== confirm_password) {
      errorBox.textContent = 'Passwords do not match.';
      errorBox.classList.add('visible');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Creating account...';

    try {
      const data = await FC.request('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ full_name, email, password })
      });
      FC.setSession(data.token, data.user);
      FC.toast('Account created! Welcome to FridgeChef.', 'success');
      setTimeout(() => {
        window.location.href = 'dashboard.html';
      }, 500);
    } catch (err) {
      errorBox.textContent = err.message;
      errorBox.classList.add('visible');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Create Free Account';
    }
  });
}
