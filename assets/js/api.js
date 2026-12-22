/**
 * FridgeChef Shared Frontend API & UI Utilities
 * Handles authentication tokens, REST API calls, navigation rendering,
 * toast notifications, and HTML escaping.
 */
const API_BASE = '/api';

const FC = {
  getToken() {
    return localStorage.getItem('fridgechef_token');
  },

  getUser() {
    try {
      const raw = localStorage.getItem('fridgechef_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  setSession(token, user) {
    localStorage.setItem('fridgechef_token', token);
    localStorage.setItem('fridgechef_user', JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem('fridgechef_token');
    localStorage.removeItem('fridgechef_user');
  },

  isLoggedIn() {
    return Boolean(this.getToken() && this.getUser());
  },

  requireAuth(redirectUrl = 'login.html') {
    if (!this.isLoggedIn()) {
      window.location.href = redirectUrl;
      return false;
    }
    return true;
  },

  async request(endpoint, options = {}) {
    const token = this.getToken();
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    let data = {};
    try {
      data = await res.json();
    } catch {
      data = { success: false, message: 'Invalid response from server.' };
    }

    if (res.status === 401 && token && !endpoint.includes('/auth/login')) {
      this.clearSession();
    }

    if (!res.ok) {
      const err = new Error(data.message || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }

    return data;
  },

  async logout() {
    try {
      await fetch(`${API_BASE}/auth/logout`, { method: 'POST' });
    } catch {
      // Ignore network errors on stateless logout
    }
    this.clearSession();
    window.location.href = 'index.html';
  },

  escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  },

  formatDate(dateStr) {
    if (!dateStr) return '—';
    const [y, m, d] = String(dateStr).slice(0, 10).split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  },

  getInitials(name) {
    if (!name) return 'FC';
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('');
  },

  toast(message, type = 'success') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const icon = type === 'success' ? '✓' : type === 'error' ? '!' : 'i';
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.innerHTML = `<span style="font-weight:700">${icon}</span><span>${this.escapeHtml(message)}</span>`;
    container.appendChild(el);

    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3200);
  },

  matchTier(percent) {
    if (percent >= 75) return { pillClass: 'match-high', barClass: 'high', label: 'Great match' };
    if (percent >= 40) return { pillClass: 'match-mid', barClass: 'mid', label: 'Partial match' };
    return { pillClass: 'match-low', barClass: 'low', label: 'Needs items' };
  },

  expiryBadge(status, label) {
    if (status === 'expired') return `<span class="badge badge-danger">⚠ ${this.escapeHtml(label)}</span>`;
    if (status === 'expiring_today') return `<span class="badge badge-danger">! ${this.escapeHtml(label)}</span>`;
    if (status === 'expiring_soon') return `<span class="badge badge-warn">⏰ ${this.escapeHtml(label)}</span>`;
    return `<span class="badge badge-fresh">✓ ${this.escapeHtml(label)}</span>`;
  },

  recipeCardHtml(recipe) {
    const tier = this.matchTier(recipe.match_percentage || 0);
    const totalTime = (Number(recipe.prep_time) || 0) + (Number(recipe.cook_time) || 0);
    const imgUrl = recipe.image_url || '/assets/images/hero-kitchen.jpg';
    const haveChips = (recipe.available_ingredients || []).slice(0, 3).map(
      (i) => `<span class="ing-chip have">✓ ${this.escapeHtml(i.name)}</span>`
    );
    const missChips = (recipe.missing_ingredients || []).slice(0, 2).map(
      (i) => `<span class="ing-chip miss">+ ${this.escapeHtml(i.name)}</span>`
    );
    const extraCount =
      Math.max(0, (recipe.available_ingredients || []).length - 3) +
      Math.max(0, (recipe.missing_ingredients || []).length - 2);

    const favClass = recipe.is_favourite ? 'fav-active' : '';
    const heart = recipe.is_favourite ? '♥' : '♡';

    return `
      <article class="recipe-card fade-up" data-recipe-id="${recipe.recipe_id}">
        <div class="recipe-media">
          <img src="${this.escapeHtml(imgUrl)}" alt="${this.escapeHtml(recipe.name)}" loading="lazy"
               onerror="this.src='/assets/images/hero-kitchen.jpg'">
          <span class="match-pill ${tier.pillClass}">${recipe.match_percentage || 0}% Match</span>
          <button type="button" class="icon-btn fav-overlay-btn ${favClass}"
                  title="${recipe.is_favourite ? 'Remove from favourites' : 'Save to favourites'}"
                  data-fav-toggle="${recipe.recipe_id}" data-is-fav="${recipe.is_favourite ? '1' : '0'}">
            ${heart}
          </button>
        </div>
        <div class="recipe-body">
          <div class="recipe-meta-top">
            <span class="badge badge-sage">${this.escapeHtml(recipe.category_name || 'General')}</span>
            <span class="recipe-time">⏱ ${totalTime} min</span>
          </div>
          <h3 class="recipe-title">${this.escapeHtml(recipe.name)}</h3>
          <p class="recipe-desc">${this.escapeHtml(recipe.description)}</p>
          <div class="match-bar-wrap">
            <div class="match-bar-track">
              <div class="match-bar-fill ${tier.barClass}" style="width: ${recipe.match_percentage || 0}%"></div>
            </div>
            <div class="match-bar-label">
              <span>${recipe.available_count || 0} of ${recipe.total_required || 0} ingredients</span>
              <span>${tier.label}</span>
            </div>
          </div>
          <div class="ing-chips">
            ${haveChips.join('')}
            ${missChips.join('')}
            ${extraCount > 0 ? `<span class="ing-chip miss">+${extraCount} more</span>` : ''}
          </div>
          <div class="recipe-footer">
            <a href="recipe-details.html?id=${recipe.recipe_id}" class="btn btn-primary btn-sm btn-block">
              View Recipe
            </a>
          </div>
        </div>
      </article>
    `;
  },

  bindFavouriteButtons(container, onChange) {
    if (!container) return;
    container.querySelectorAll('[data-fav-toggle]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();

        if (!FC.isLoggedIn()) {
          FC.toast('Please log in to save favourite recipes.', 'info');
          setTimeout(() => { window.location.href = 'login.html'; }, 700);
          return;
        }

        const recipeId = btn.dataset.favToggle;
        const isFav = btn.dataset.isFav === '1';

        try {
          if (isFav) {
            await FC.request(`/favourites/${recipeId}`, { method: 'DELETE' });
            btn.dataset.isFav = '0';
            btn.classList.remove('fav-active');
            btn.textContent = '♡';
            btn.title = 'Save to favourites';
            FC.toast('Removed from favourites.', 'info');
          } else {
            await FC.request(`/favourites/${recipeId}`, { method: 'POST' });
            btn.dataset.isFav = '1';
            btn.classList.add('fav-active');
            btn.textContent = '♥';
            btn.title = 'Remove from favourites';
            FC.toast('Saved to favourites!', 'success');
          }
          if (typeof onChange === 'function') onChange(recipeId, !isFav);
        } catch (err) {
          FC.toast(err.message, 'error');
        }
      });
    });
  },

  renderNavbar(activePage = '') {
    const user = this.getUser();
    const loggedIn = this.isLoggedIn();
    const isAdmin = loggedIn && user.role === 'admin';

    const navTarget = document.getElementById('navbar-root');
    if (!navTarget) return;

    const logoSvg = `
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
        <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/>
        <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/>
      </svg>
    `;

    const links = loggedIn
      ? `
        <li><a href="dashboard.html" class="${activePage === 'dashboard' ? 'active' : ''}">Dashboard</a></li>
        <li><a href="inventory.html" class="${activePage === 'inventory' ? 'active' : ''}">My Fridge</a></li>
        <li><a href="recipes.html" class="${activePage === 'recipes' ? 'active' : ''}">Recipes</a></li>
        <li><a href="favourites.html" class="${activePage === 'favourites' ? 'active' : ''}">Favourites</a></li>
        ${isAdmin ? `<li><a href="admin.html" class="${activePage === 'admin' ? 'active' : ''}">Admin</a></li>` : ''}
      `
      : `
        <li><a href="index.html" class="${activePage === 'home' ? 'active' : ''}">Home</a></li>
        <li><a href="recipes.html" class="${activePage === 'recipes' ? 'active' : ''}">Recipes</a></li>
        <li><a href="admin.html" class="${activePage === 'admin' ? 'active' : ''}">Admin</a></li>
      `;

    const actions = loggedIn
      ? `
        <div class="user-pill">
          <span class="user-avatar">${this.escapeHtml(this.getInitials(user.full_name))}</span>
          <span class="user-name">${this.escapeHtml(user.full_name.split(' ')[0])}</span>
        </div>
        <button type="button" class="btn btn-cream btn-sm" id="logout-btn">Logout</button>
      `
      : `
        <a href="login.html" class="btn btn-ghost btn-sm">Login</a>
        <a href="register.html" class="btn btn-primary btn-sm">Get Started</a>
      `;

    navTarget.innerHTML = `
      <header class="navbar">
        <div class="container navbar-inner">
          <a href="${loggedIn ? 'dashboard.html' : 'index.html'}" class="brand">
            <span class="brand-icon">${logoSvg}</span>
            <span>FridgeChef</span>
          </a>
          <ul class="nav-links" id="nav-links">
            ${links}
          </ul>
          <div class="nav-actions">
            ${actions}
            <button type="button" class="mobile-toggle" id="mobile-toggle" aria-label="Toggle menu">☰</button>
          </div>
        </div>
      </header>
    `;

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) logoutBtn.addEventListener('click', () => this.logout());

    const mobileToggle = document.getElementById('mobile-toggle');
    const navLinks = document.getElementById('nav-links');
    if (mobileToggle && navLinks) {
      mobileToggle.addEventListener('click', () => {
        navLinks.classList.toggle('open');
      });
    }
  },

  renderFooter() {
    const footerTarget = document.getElementById('footer-root');
    if (!footerTarget) return;
    footerTarget.innerHTML = `
      <footer class="footer">
        <div class="container footer-inner">
          <div>
            <strong style="color: var(--sage-700); font-family: var(--font-display);">FridgeChef</strong>
            — Smart Rule-Based Recipe Recommendation System
          </div>
          <div>Reduce food waste · Cook smarter with what you have</div>
        </div>
      </footer>
    `;
  }
};
