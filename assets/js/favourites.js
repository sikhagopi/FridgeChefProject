/**
 * FridgeChef Favourites Controller (favourites.html)
 */
if (FC.requireAuth()) {
  FC.renderNavbar('favourites');
  FC.renderFooter();

  const grid = document.getElementById('favourites-grid');

  async function loadFavourites() {
    try {
      const data = await FC.request('/favourites');
      const favs = data.favourites || [];

      if (favs.length === 0) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1 / -1;">
            <div class="empty-state-icon">♡</div>
            <h3>No favourite recipes yet</h3>
            <p>Tap the heart icon on any recipe to save it here for quick cooking later.</p>
            <a href="recipes.html" class="btn btn-primary btn-sm">Browse Recipes</a>
          </div>
        `;
        return;
      }

      grid.innerHTML = favs.map((r) => FC.recipeCardHtml(r)).join('');
      FC.bindFavouriteButtons(grid, () => {
        // Reload list immediately when a user removes a favourite
        loadFavourites();
      });
    } catch (err) {
      FC.toast(err.message, 'error');
      grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><p>${FC.escapeHtml(err.message)}</p></div>`;
    }
  }

  loadFavourites();
}
