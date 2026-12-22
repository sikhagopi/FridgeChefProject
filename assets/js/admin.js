/**
 * FridgeChef Admin Panel Controller (admin.html)
 * Handles Admin login, dashboard stats, viewing users, and CRUD for recipes & categories.
 */
FC.renderNavbar('admin');
FC.renderFooter();

const loginSection = document.getElementById('admin-login-section');
const dashSection = document.getElementById('admin-dashboard-section');

let adminRecipes = [];
let adminCategories = [];

function showView() {
  const user = FC.getUser();
  if (FC.isLoggedIn() && user && user.role === 'admin') {
    loginSection.style.display = 'none';
    dashSection.style.display = 'block';
    loadAllAdminData();
  } else {
    loginSection.style.display = 'block';
    dashSection.style.display = 'none';
  }
}

// Admin Login Form
document.getElementById('admin-login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errBox = document.getElementById('admin-login-error');
  const btn = document.getElementById('admin-login-btn');
  errBox.classList.remove('visible');

  const email = document.getElementById('admin-email').value.trim();
  const password = document.getElementById('admin-password').value;

  if (!email || !password) {
    errBox.textContent = 'Please enter admin email and password.';
    errBox.classList.add('visible');
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Verifying...';

  try {
    const data = await FC.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    if (data.user.role !== 'admin') {
      throw new Error('This account does not have administrator privileges.');
    }
    FC.setSession(data.token, data.user);
    FC.renderNavbar('admin');
    FC.toast('Signed in to Admin Panel.', 'success');
    showView();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.add('visible');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Sign In to Admin Panel';
  }
});

// Tabs switching
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
  });
});

// Close modal buttons
document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.closeModal).classList.remove('open');
  });
});
['recipe-modal', 'category-modal'].forEach((id) => {
  const m = document.getElementById(id);
  m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('open'); });
});

async function loadAllAdminData() {
  try {
    const [statsRes, recipesRes, catsRes, usersRes] = await Promise.all([
      FC.request('/admin/stats'),
      FC.request('/admin/recipes'),
      FC.request('/categories'),
      FC.request('/admin/users')
    ]);

    document.getElementById('adm-stat-users').textContent = statsRes.stats.total_users;
    document.getElementById('adm-stat-recipes').textContent = statsRes.stats.total_recipes;
    document.getElementById('adm-stat-categories').textContent = statsRes.stats.total_categories;
    document.getElementById('adm-stat-ingredients').textContent = statsRes.stats.total_ingredients;

    adminRecipes = recipesRes.recipes || [];
    adminCategories = catsRes.categories || [];
    renderRecipesTable(adminRecipes);
    renderCategoriesTable(adminCategories);
    renderUsersTable(usersRes.users || []);
  } catch (err) {
    FC.toast(err.message, 'error');
  }
}

function renderRecipesTable(recipes) {
  const tbody = document.getElementById('admin-recipes-tbody');
  if (recipes.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5"><div class="empty-state" style="border:none;"><h3>No recipes yet</h3><p>Click “+ Add Recipe” to create the first dish.</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = recipes.map((r) => `
    <tr>
      <td>
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <img class="table-thumb" src="${FC.escapeHtml(r.image_url || '/assets/images/hero-kitchen.jpg')}"
               alt="${FC.escapeHtml(r.name)}" onerror="this.src='/assets/images/hero-kitchen.jpg'">
          <div>
            <strong style="color: var(--ink-900); display: block;">${FC.escapeHtml(r.name)}</strong>
            <small style="color: var(--ink-400);">${r.servings} servings</small>
          </div>
        </div>
      </td>
      <td><span class="badge badge-sage">${FC.escapeHtml(r.category_name || 'Uncategorized')}</span></td>
      <td>${r.prep_time + r.cook_time} min</td>
      <td>${(r.ingredients || []).length} items</td>
      <td style="text-align: right;">
        <div class="table-actions">
          <a href="recipe-details.html?id=${r.recipe_id}" class="btn btn-cream btn-sm">View</a>
          <button type="button" class="btn btn-secondary btn-sm" data-edit-recipe="${r.recipe_id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-recipe="${r.recipe_id}" data-del-name="${FC.escapeHtml(r.name)}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('[data-edit-recipe]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = adminRecipes.find((x) => x.recipe_id === Number(btn.dataset.editRecipe));
      if (rec) openRecipeModal(rec);
    });
  });

  tbody.querySelectorAll('[data-del-recipe]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(`Delete recipe "${btn.dataset.delName}"? This cannot be undone.`)) return;
      try {
        await FC.request(`/admin/recipes/${btn.dataset.delRecipe}`, { method: 'DELETE' });
        FC.toast('Recipe deleted.', 'info');
        loadAllAdminData();
      } catch (err) {
        FC.toast(err.message, 'error');
      }
    });
  });
}

function renderCategoriesTable(categories) {
  const tbody = document.getElementById('admin-categories-tbody');
  if (categories.length === 0) {
    tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state" style="border:none;"><h3>No categories yet</h3></div></td></tr>`;
    return;
  }

  tbody.innerHTML = categories.map((c) => `
    <tr>
      <td><strong style="color: var(--ink-900);">${FC.escapeHtml(c.name)}</strong></td>
      <td>${FC.escapeHtml(c.description || '—')}</td>
      <td><span class="badge badge-neutral">${c.recipe_count} recipe${c.recipe_count === 1 ? '' : 's'}</span></td>
      <td style="text-align: right;">
        <div class="table-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-edit-cat="${c.category_id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-del-cat="${c.category_id}" data-del-name="${FC.escapeHtml(c.name)}">Delete</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('[data-edit-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = adminCategories.find((x) => x.category_id === Number(btn.dataset.editCat));
      if (cat) openCategoryModal(cat);
    });
  });

  tbody.querySelectorAll('[data-del-cat]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm(`Delete category "${btn.dataset.delName}"? Recipes in this category will remain uncategorized.`)) return;
      try {
        await FC.request(`/admin/categories/${btn.dataset.delCat}`, { method: 'DELETE' });
        FC.toast('Category deleted.', 'info');
        loadAllAdminData();
      } catch (err) {
        FC.toast(err.message, 'error');
      }
    });
  });
}

function renderUsersTable(users) {
  const tbody = document.getElementById('admin-users-tbody');
  if (users.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state" style="border:none;"><h3>No registered users</h3></div></td></tr>`;
    return;
  }
  tbody.innerHTML = users.map((u) => `
    <tr>
      <td><strong style="color: var(--ink-900);">${FC.escapeHtml(u.full_name)}</strong></td>
      <td>${FC.escapeHtml(u.email)}</td>
      <td><span class="badge ${u.role === 'admin' ? 'badge-sage' : 'badge-neutral'}">${FC.escapeHtml(u.role)}</span></td>
      <td>${u.inventory_count}</td>
      <td>${u.favourites_count}</td>
      <td>${FC.formatDate(u.created_at)}</td>
    </tr>
  `).join('');
}

// ---------- Recipe Modal Logic ----------
const ingContainer = document.getElementById('recipe-ingredients-container');

function addIngredientRow(name = '', qty = '', unit = '') {
  const row = document.createElement('div');
  row.className = 'ingredient-row-input';
  row.innerHTML = `
    <input type="text" class="form-control ing-row-name" placeholder="Ingredient (e.g. Egg)" value="${FC.escapeHtml(name)}" required>
    <input type="text" class="form-control ing-row-qty" placeholder="Qty (e.g. 2)" value="${FC.escapeHtml(qty)}">
    <input type="text" class="form-control ing-row-unit" placeholder="Unit (pcs/g)" value="${FC.escapeHtml(unit)}">
    <button type="button" class="icon-btn danger" title="Remove row">✕</button>
  `;
  row.querySelector('button').addEventListener('click', () => {
    if (ingContainer.children.length > 1) row.remove();
  });
  ingContainer.appendChild(row);
}

document.getElementById('add-ing-row-btn').addEventListener('click', () => addIngredientRow());

function openRecipeModal(recipe = null) {
  document.getElementById('recipe-modal-error').classList.remove('visible');
  const form = document.getElementById('admin-recipe-form');
  form.reset();

  const catSelect = document.getElementById('rec-category');
  catSelect.innerHTML = `<option value="">-- Select Category --</option>` +
    adminCategories.map((c) => `<option value="${c.category_id}">${FC.escapeHtml(c.name)}</option>`).join('');

  ingContainer.innerHTML = '';

  if (recipe) {
    document.getElementById('recipe-modal-title').textContent = 'Edit Recipe';
    document.getElementById('save-recipe-btn').textContent = 'Update Recipe';
    document.getElementById('edit-recipe-id').value = recipe.recipe_id;
    document.getElementById('rec-name').value = recipe.name;
    catSelect.value = recipe.category_id || '';
    document.getElementById('rec-desc').value = recipe.description;
    document.getElementById('rec-image').value = recipe.image_url || '';
    document.getElementById('rec-prep').value = recipe.prep_time;
    document.getElementById('rec-cook').value = recipe.cook_time;
    document.getElementById('rec-servings').value = recipe.servings;
    document.getElementById('rec-instructions').value = recipe.instructions;
    (recipe.ingredients || []).forEach((i) => addIngredientRow(i.name, i.quantity, i.unit));
    if ((recipe.ingredients || []).length === 0) addIngredientRow();
  } else {
    document.getElementById('recipe-modal-title').textContent = 'Add Recipe';
    document.getElementById('save-recipe-btn').textContent = 'Save Recipe';
    document.getElementById('edit-recipe-id').value = '';
    document.getElementById('rec-image').value = '/assets/images/hero-kitchen.jpg';
    addIngredientRow();
    addIngredientRow();
  }

  document.getElementById('recipe-modal').classList.add('open');
}

document.getElementById('admin-add-recipe-btn').addEventListener('click', () => openRecipeModal(null));

document.getElementById('admin-recipe-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errBox = document.getElementById('recipe-modal-error');
  const saveBtn = document.getElementById('save-recipe-btn');
  errBox.classList.remove('visible');

  const ingredients = [...ingContainer.querySelectorAll('.ingredient-row-input')]
    .map((row) => ({
      name: row.querySelector('.ing-row-name').value.trim(),
      quantity: row.querySelector('.ing-row-qty').value.trim(),
      unit: row.querySelector('.ing-row-unit').value.trim()
    }))
    .filter((i) => i.name);

  const payload = {
    name: document.getElementById('rec-name').value.trim(),
    category_id: document.getElementById('rec-category').value || null,
    description: document.getElementById('rec-desc').value.trim(),
    image_url: document.getElementById('rec-image').value.trim() || '/assets/images/hero-kitchen.jpg',
    prep_time: Number(document.getElementById('rec-prep').value) || 10,
    cook_time: Number(document.getElementById('rec-cook').value) || 15,
    servings: Number(document.getElementById('rec-servings').value) || 2,
    instructions: document.getElementById('rec-instructions').value.trim(),
    ingredients
  };

  if (!payload.name || !payload.description || !payload.instructions) {
    errBox.textContent = 'Name, description, and instructions are required.';
    errBox.classList.add('visible');
    return;
  }
  if (payload.ingredients.length === 0) {
    errBox.textContent = 'Please add at least one ingredient.';
    errBox.classList.add('visible');
    return;
  }

  const editId = document.getElementById('edit-recipe-id').value;
  saveBtn.disabled = true;
  saveBtn.textContent = editId ? 'Updating...' : 'Saving...';

  try {
    if (editId) {
      await FC.request(`/admin/recipes/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      FC.toast('Recipe updated successfully!', 'success');
    } else {
      await FC.request('/admin/recipes', { method: 'POST', body: JSON.stringify(payload) });
      FC.toast('Recipe added successfully!', 'success');
    }
    document.getElementById('recipe-modal').classList.remove('open');
    loadAllAdminData();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.add('visible');
  } finally {
    saveBtn.disabled = false;
    saveBtn.textContent = editId ? 'Update Recipe' : 'Save Recipe';
  }
});

// ---------- Category Modal Logic ----------
function openCategoryModal(cat = null) {
  document.getElementById('cat-modal-error').classList.remove('visible');
  document.getElementById('admin-cat-form').reset();

  if (cat) {
    document.getElementById('cat-modal-title').textContent = 'Edit Category';
    document.getElementById('save-cat-btn').textContent = 'Update Category';
    document.getElementById('edit-cat-id').value = cat.category_id;
    document.getElementById('cat-name').value = cat.name;
    document.getElementById('cat-desc').value = cat.description || '';
  } else {
    document.getElementById('cat-modal-title').textContent = 'Add Category';
    document.getElementById('save-cat-btn').textContent = 'Save Category';
    document.getElementById('edit-cat-id').value = '';
  }
  document.getElementById('category-modal').classList.add('open');
}

document.getElementById('admin-add-cat-btn').addEventListener('click', () => openCategoryModal(null));

document.getElementById('admin-cat-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const errBox = document.getElementById('cat-modal-error');
  const saveBtn = document.getElementById('save-cat-btn');
  errBox.classList.remove('visible');

  const payload = {
    name: document.getElementById('cat-name').value.trim(),
    description: document.getElementById('cat-desc').value.trim()
  };

  if (!payload.name) {
    errBox.textContent = 'Category name is required.';
    errBox.classList.add('visible');
    return;
  }

  const editId = document.getElementById('edit-cat-id').value;
  saveBtn.disabled = true;

  try {
    if (editId) {
      await FC.request(`/admin/categories/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      FC.toast('Category updated!', 'success');
    } else {
      await FC.request('/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
      FC.toast('Category added!', 'success');
    }
    document.getElementById('category-modal').classList.remove('open');
    loadAllAdminData();
  } catch (err) {
    errBox.textContent = err.message;
    errBox.classList.add('visible');
  } finally {
    saveBtn.disabled = false;
  }
});

showView();
