/**
 * FridgeChef Recipe Recommendations Controller (recipes.html)
 */
FC.renderNavbar('recipes');
FC.renderFooter();

const grid = document.getElementById('recipes-grid');
const banner = document.getElementById('recipes-info-banner');
const searchInput = document.getElementById('recipe-search');
const catFilter = document.getElementById('recipe-category-filter');
const matchFilter = document.getElementById('recipe-match-filter');

async function loadCategories() {
  try {
    const data = await FC.request('/categories');
    const cats = data.categories || [];
    catFilter.innerHTML = `<option value="all">All Categories</option>` +
      cats.map((c) => `<option value="${c.category_id}">${FC.escapeHtml(c.name)} (${c.recipe_count})</option>`).join('');
  } catch {
    // Keep default All Categories option
  }
}

async function loadRecipes() {
  const params = new URLSearchParams();
  if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
  if (catFilter.value !== 'all') params.set('category_id', catFilter.value);
  if (Number(matchFilter.value) > 0) params.set('min_match', matchFilter.value);

  try {
    const data = await FC.request(`/recipes?${params.toString()}`);
    const recipes = data.recipes || [];

    if (!FC.isLoggedIn()) {
      banner.innerHTML = `
        <div class="alert-banner info fade-up">
          <div><strong>Tip:</strong> Sign in and add your fridge ingredients to see personalized match percentages for every recipe.</div>
          <a href="login.html" class="btn btn-primary btn-sm">Sign In</a>
        </div>
      `;
    } else if (!data.has_inventory) {
      banner.innerHTML = `
        <div class="alert-banner info fade-up">
          <div><strong>Your fridge is empty!</strong> Add a few ingredients to calculate exact match percentages.</div>
          <a href="inventory.html" class="btn btn-primary btn-sm">+ Add Ingredients</a>
        </div>
      `;
    } else {
      banner.innerHTML = '';
    }

    if (recipes.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-state-icon">🍳</div>
          <h3>No matching recipes found</h3>
          <p>Try lowering the minimum match percentage or clearing your search filters.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="reset-filters-btn">Clear Filters</button>
        </div>
      `;
      const resetBtn = document.getElementById('reset-filters-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          searchInput.value = '';
          catFilter.value = 'all';
          matchFilter.value = '0';
          loadRecipes();
        });
      }
      return;
    }

    grid.innerHTML = recipes.map((r) => FC.recipeCardHtml(r)).join('');
    FC.bindFavouriteButtons(grid);
  } catch (err) {
    FC.toast(err.message, 'error');
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><p>${FC.escapeHtml(err.message)}</p></div>`;
  }
}

let timer = null;
searchInput.addEventListener('input', () => {
  clearTimeout(timer);
  timer = setTimeout(loadRecipes, 220);
});
catFilter.addEventListener('change', loadRecipes);
matchFilter.addEventListener('change', loadRecipes);

loadCategories();
loadRecipes();
