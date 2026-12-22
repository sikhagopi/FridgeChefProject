/**
 * FridgeChef Recipe Details Controller (recipe-details.html?id=...)
 */
FC.renderNavbar('recipes');
FC.renderFooter();

const root = document.getElementById('recipe-detail-root');
const params = new URLSearchParams(window.location.search);
const recipeId = params.get('id');

async function loadRecipeDetail() {
  if (!recipeId) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🍽️</div>
        <h3>No recipe selected</h3>
        <p>Browse our recommendations to view full ingredients and cooking steps.</p>
        <a href="recipes.html" class="btn btn-primary btn-sm">Browse Recipes</a>
      </div>
    `;
    return;
  }

  try {
    const data = await FC.request(`/recipes/${recipeId}`);
    const r = data.recipe;
    const tier = FC.matchTier(r.match_percentage || 0);
    const totalTime = (Number(r.prep_time) || 0) + (Number(r.cook_time) || 0);
    document.title = `${r.name} — FridgeChef`;

    const availableHtml = (r.available_ingredients || []).map((i) => `
      <li class="ingredient-check-item have">
        <span><strong>✓ ${FC.escapeHtml(i.name)}</strong></span>
        <span style="font-size: 0.84rem; opacity: 0.9;">${FC.escapeHtml(i.quantity)} ${FC.escapeHtml(i.unit)}</span>
      </li>
    `).join('');

    const missingHtml = (r.missing_ingredients || []).map((i) => `
      <li class="ingredient-check-item miss">
        <span>+ ${FC.escapeHtml(i.name)}</span>
        <span style="font-size: 0.84rem; color: var(--ink-500);">${FC.escapeHtml(i.quantity)} ${FC.escapeHtml(i.unit)}</span>
      </li>
    `).join('');

    const stepsHtml = (r.steps || []).map((step, idx) => `
      <li class="step-item">
        <span class="step-number">${idx + 1}</span>
        <p class="step-text">${FC.escapeHtml(step)}</p>
      </li>
    `).join('');

    root.innerHTML = `
      <article class="detail-hero fade-up">
        <div class="detail-image">
          <img src="${FC.escapeHtml(r.image_url || '/assets/images/hero-kitchen.jpg')}"
               alt="${FC.escapeHtml(r.name)}"
               onerror="this.src='/assets/images/hero-kitchen.jpg'">
        </div>
        <div class="detail-summary">
          <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
            <span class="badge badge-sage">${FC.escapeHtml(r.category_name || 'General')}</span>
            <span class="badge ${r.match_percentage >= 75 ? 'badge-fresh' : r.match_percentage >= 40 ? 'badge-warn' : 'badge-neutral'}">
              ${r.match_percentage}% Match (${r.available_count}/${r.total_required})
            </span>
          </div>
          <h1>${FC.escapeHtml(r.name)}</h1>
          <p>${FC.escapeHtml(r.description)}</p>

          <div class="detail-meta-grid">
            <div class="detail-meta-box">
              <span>Prep Time</span>
              <strong>${r.prep_time} min</strong>
            </div>
            <div class="detail-meta-box">
              <span>Cook Time</span>
              <strong>${r.cook_time} min</strong>
            </div>
            <div class="detail-meta-box">
              <span>Total · Serves</span>
              <strong>${totalTime}m · ${r.servings || 2}</strong>
            </div>
          </div>

          <div class="match-bar-wrap" style="margin-bottom: 1.4rem;">
            <div class="match-bar-track" style="height: 9px;">
              <div class="match-bar-fill ${tier.barClass}" style="width: ${r.match_percentage}%"></div>
            </div>
            <div class="match-bar-label">
              <span>Ingredient Match Score</span>
              <span><strong>${r.match_percentage}%</strong> — ${tier.label}</span>
            </div>
          </div>

          <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
            <button type="button" class="btn ${r.is_favourite ? 'btn-danger' : 'btn-primary'}" id="detail-fav-btn">
              ${r.is_favourite ? '♥ Saved in Favourites' : '♡ Save to Favourites'}
            </button>
            <a href="inventory.html" class="btn btn-secondary">Manage My Fridge</a>
          </div>
        </div>
      </article>

      <section class="detail-body-grid fade-up">
        <div class="card">
          <h2 class="section-title" style="font-size: 1.3rem;">Ingredients Breakdown</h2>
          <p style="font-size: 0.88rem; color: var(--ink-500); margin-top: 0.25rem;">
            Green items are already in your fridge. Dashed items are missing.
          </p>

          ${r.available_ingredients.length > 0 ? `
            <h3 style="font-size: 0.84rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--success-text); margin-top: 1.25rem;">
              Available in Fridge (${r.available_ingredients.length})
            </h3>
            <ul class="ingredient-check-list">${availableHtml}</ul>
          ` : ''}

          ${r.missing_ingredients.length > 0 ? `
            <h3 style="font-size: 0.84rem; text-transform: uppercase; letter-spacing: 0.04em; color: var(--ink-500); margin-top: 1.35rem;">
              Missing Ingredients (${r.missing_ingredients.length})
            </h3>
            <ul class="ingredient-check-list">${missingHtml}</ul>
          ` : `
            <div class="alert-banner info" style="margin-top: 1.25rem; margin-bottom: 0;">
              <strong>🎉 100% Match!</strong> You have every required ingredient in your fridge.
            </div>
          `}
        </div>

        <div class="card">
          <h2 class="section-title" style="font-size: 1.3rem;">Step-by-Step Instructions</h2>
          <p style="font-size: 0.88rem; color: var(--ink-500); margin-top: 0.25rem;">
            Follow these simple steps to prepare ${FC.escapeHtml(r.name)}.
          </p>
          <ol class="steps-list">${stepsHtml}</ol>
        </div>
      </section>
    `;

    let isFav = Boolean(r.is_favourite);
    const favBtn = document.getElementById('detail-fav-btn');
    favBtn.addEventListener('click', async () => {
      if (!FC.isLoggedIn()) {
        FC.toast('Please sign in to save favourites.', 'info');
        setTimeout(() => { window.location.href = 'login.html'; }, 700);
        return;
      }
      try {
        if (isFav) {
          await FC.request(`/favourites/${r.recipe_id}`, { method: 'DELETE' });
          isFav = false;
          favBtn.className = 'btn btn-primary';
          favBtn.textContent = '♡ Save to Favourites';
          FC.toast('Removed from favourites.', 'info');
        } else {
          await FC.request(`/favourites/${r.recipe_id}`, { method: 'POST' });
          isFav = true;
          favBtn.className = 'btn btn-danger';
          favBtn.textContent = '♥ Saved in Favourites';
          FC.toast('Saved to favourites!', 'success');
        }
      } catch (err) {
        FC.toast(err.message, 'error');
      }
    });
  } catch (err) {
    root.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">⚠</div>
        <h3>Recipe could not be loaded</h3>
        <p>${FC.escapeHtml(err.message)}</p>
        <a href="recipes.html" class="btn btn-primary btn-sm">Back to Recipes</a>
      </div>
    `;
  }
}

loadRecipeDetail();
