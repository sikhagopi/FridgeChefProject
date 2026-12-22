/**
 * FridgeChef Dashboard Controller (dashboard.html)
 */
if (FC.requireAuth()) {
  FC.renderNavbar('dashboard');
  FC.renderFooter();

  const user = FC.getUser();
  const heading = document.getElementById('welcome-heading');
  if (heading && user) {
    heading.textContent = `Welcome back, ${user.full_name.split(' ')[0]}`;
  }

  async function loadDashboard() {
    const recentList = document.getElementById('recent-ingredients-list');
    const recipesGrid = document.getElementById('recommended-recipes-grid');
    const alertSlot = document.getElementById('expiry-alert-slot');

    try {
      const data = await FC.request('/dashboard');
      const stats = data.stats;

      document.getElementById('stat-ingredients').textContent = stats.total_ingredients;
      document.getElementById('stat-recipes').textContent = stats.total_recipes;
      document.getElementById('stat-expiring').textContent = stats.expiring_soon;
      document.getElementById('stat-favourites').textContent = stats.total_favourites;

      // Expiry warning banner
      if (data.expiring_items && data.expiring_items.length > 0) {
        const names = data.expiring_items.map((i) => FC.escapeHtml(i.ingredient_name)).join(', ');
        alertSlot.innerHTML = `
          <div class="alert-banner warn fade-up">
            <div>
              <strong>⏰ Expiry Alert:</strong>
              ${stats.expiring_soon} item${stats.expiring_soon > 1 ? 's' : ''} need attention (${names}). Use them in a recipe soon to avoid waste!
            </div>
            <a href="inventory.html" class="btn btn-cream btn-sm">Review Fridge</a>
          </div>
        `;
      } else {
        alertSlot.innerHTML = '';
      }

      // Recently added ingredients
      if (!data.recent_ingredients || data.recent_ingredients.length === 0) {
        recentList.innerHTML = `
          <div class="empty-state" style="padding: 2rem 1rem;">
            <div class="empty-state-icon" style="font-size: 2rem;">🥕</div>
            <h3 style="font-size: 1.1rem;">Your fridge is empty</h3>
            <p style="font-size: 0.87rem;">Add the ingredients you have at home to unlock personalized recipe match scores.</p>
            <a href="inventory.html" class="btn btn-primary btn-sm">+ Add Ingredient</a>
          </div>
        `;
      } else {
        recentList.innerHTML = data.recent_ingredients.map((item) => `
          <div class="recent-item">
            <div>
              <div class="recent-item-name">${FC.escapeHtml(item.ingredient_name)}</div>
              <div class="recent-item-meta">${item.quantity} ${FC.escapeHtml(item.unit)} · ${FC.escapeHtml(item.category)}</div>
            </div>
            <div>${FC.expiryBadge(item.expiry_status, item.expiry_label)}</div>
          </div>
        `).join('');
      }

      // Top recommended recipes
      if (!data.recommended_recipes || data.recommended_recipes.length === 0) {
        recipesGrid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <h3>No recipes found</h3>
            <p>Check back soon or ask the admin to add more recipes.</p>
          </div>
        `;
      } else {
        recipesGrid.innerHTML = data.recommended_recipes.map((r) => FC.recipeCardHtml(r)).join('');
        FC.bindFavouriteButtons(recipesGrid, async () => {
          // Keep favourites stat in sync
          const updated = await FC.request('/dashboard');
          document.getElementById('stat-favourites').textContent = updated.stats.total_favourites;
        });
      }
    } catch (err) {
      FC.toast(err.message, 'error');
      recentList.innerHTML = `<div class="empty-state"><p>${FC.escapeHtml(err.message)}</p></div>`;
      recipesGrid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><p>${FC.escapeHtml(err.message)}</p></div>`;
    }
  }

  loadDashboard();
}
