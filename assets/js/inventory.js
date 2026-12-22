/**
 * FridgeChef Fridge Inventory Controller (inventory.html)
 * Full CRUD with live search, category/freshness filters, autocomplete, and expiry warnings.
 */
if (FC.requireAuth()) {
  FC.renderNavbar('inventory');
  FC.renderFooter();

  const tbody = document.getElementById('inventory-tbody');
  const banner = document.getElementById('inventory-warning-banner');
  const searchInput = document.getElementById('inv-search');
  const categoryFilter = document.getElementById('inv-category-filter');
  const expiryFilter = document.getElementById('inv-expiry-filter');

  const modal = document.getElementById('ingredient-modal');
  const modalTitle = document.getElementById('modal-title');
  const modalError = document.getElementById('modal-error');
  const form = document.getElementById('ingredient-form');
  const saveBtn = document.getElementById('save-ing-btn');

  const editIdInput = document.getElementById('edit-inventory-id');
  const nameInput = document.getElementById('ing-name');
  const catInput = document.getElementById('ing-category');
  const qtyInput = document.getElementById('ing-qty');
  const unitInput = document.getElementById('ing-unit');
  const expiryInput = document.getElementById('ing-expiry');

  let currentItems = [];
  let masterIngredients = [];

  function defaultExpiryDate(daysAhead = 7) {
    const dt = new Date();
    dt.setDate(dt.getDate() + daysAhead);
    return dt.toISOString().slice(0, 10);
  }

  async function loadMasterIngredients() {
    try {
      const data = await FC.request('/inventory/ingredients-list');
      masterIngredients = data.ingredients || [];
      const datalist = document.getElementById('ingredient-suggestions');
      datalist.innerHTML = masterIngredients
        .map((i) => `<option value="${FC.escapeHtml(i.name)}"></option>`)
        .join('');
    } catch {
      // Optional enhancement — ignore errors
    }
  }

  // Auto-fill default category/unit when user selects a known ingredient
  nameInput.addEventListener('change', () => {
    const match = masterIngredients.find(
      (i) => i.name.toLowerCase() === nameInput.value.trim().toLowerCase()
    );
    if (match && !editIdInput.value) {
      if ([...catInput.options].some((o) => o.value === match.default_category)) {
        catInput.value = match.default_category;
      }
      if ([...unitInput.options].some((o) => o.value === match.default_unit)) {
        unitInput.value = match.default_unit;
      }
    }
  });

  function openModal(item = null) {
    modalError.classList.remove('visible');
    form.reset();

    if (item) {
      modalTitle.textContent = 'Edit Ingredient';
      saveBtn.textContent = 'Update Ingredient';
      editIdInput.value = item.inventory_id;
      nameInput.value = item.ingredient_name;
      catInput.value = item.category;
      qtyInput.value = item.quantity;
      unitInput.value = item.unit;
      expiryInput.value = String(item.expiry_date).slice(0, 10);
    } else {
      modalTitle.textContent = 'Add Ingredient';
      saveBtn.textContent = 'Save Ingredient';
      editIdInput.value = '';
      expiryInput.value = defaultExpiryDate(7);
      qtyInput.value = 1;
    }
    modal.classList.add('open');
    setTimeout(() => nameInput.focus(), 60);
  }

  function closeModal() {
    modal.classList.remove('open');
  }

  document.getElementById('add-item-btn').addEventListener('click', () => openModal(null));
  document.getElementById('close-modal-btn').addEventListener('click', closeModal);
  document.getElementById('cancel-modal-btn').addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  async function loadInventory() {
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('search', searchInput.value.trim());
    if (categoryFilter.value !== 'all') params.set('category', categoryFilter.value);
    if (expiryFilter.value !== 'all') params.set('expiry', expiryFilter.value);

    try {
      const data = await FC.request(`/inventory?${params.toString()}`);
      currentItems = data.items || [];

      const warnCount = currentItems.filter((i) => i.expiry_status !== 'fresh').length;
      if (warnCount > 0 && expiryFilter.value === 'all') {
        banner.innerHTML = `
          <div class="alert-banner warn fade-up">
            <div>
              <strong>⚠ Freshness Warning:</strong>
              ${warnCount} ingredient${warnCount > 1 ? 's are' : ' is'} expired or expiring within 3 days.
            </div>
            <a href="recipes.html" class="btn btn-cream btn-sm">Find Recipes to Use Them</a>
          </div>
        `;
      } else {
        banner.innerHTML = '';
      }

      if (currentItems.length === 0) {
        tbody.innerHTML = `
          <tr>
            <td colspan="6">
              <div class="empty-state" style="border: none; padding: 2.5rem 1rem;">
                <div class="empty-state-icon">🧊</div>
                <h3>No ingredients found</h3>
                <p>Click “+ Add Ingredient” to start tracking items in your refrigerator.</p>
                <button type="button" class="btn btn-primary btn-sm" id="empty-add-btn">+ Add Ingredient</button>
              </div>
            </td>
          </tr>
        `;
        const emptyAdd = document.getElementById('empty-add-btn');
        if (emptyAdd) emptyAdd.addEventListener('click', () => openModal(null));
        return;
      }

      tbody.innerHTML = currentItems.map((item) => {
        const rowClass =
          item.expiry_status === 'expired'
            ? 'row-expired'
            : item.expiry_status !== 'fresh'
            ? 'row-warning'
            : '';

        return `
          <tr class="${rowClass}">
            <td><strong style="color: var(--ink-900);">${FC.escapeHtml(item.ingredient_name)}</strong></td>
            <td><span class="badge badge-neutral">${FC.escapeHtml(item.category)}</span></td>
            <td>${Number(item.quantity)} ${FC.escapeHtml(item.unit)}</td>
            <td>${FC.formatDate(item.expiry_date)}</td>
            <td>${FC.expiryBadge(item.expiry_status, item.expiry_label)}</td>
            <td style="text-align: right;">
              <div class="table-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-edit-id="${item.inventory_id}">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-del-id="${item.inventory_id}" data-del-name="${FC.escapeHtml(item.ingredient_name)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');

      tbody.querySelectorAll('[data-edit-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = Number(btn.dataset.editId);
          const item = currentItems.find((i) => i.inventory_id === id);
          if (item) openModal(item);
        });
      });

      tbody.querySelectorAll('[data-del-id]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.dataset.delId;
          const name = btn.dataset.delName;
          if (!confirm(`Remove "${name}" from your fridge?`)) return;
          try {
            await FC.request(`/inventory/${id}`, { method: 'DELETE' });
            FC.toast(`${name} removed from fridge.`, 'info');
            loadInventory();
          } catch (err) {
            FC.toast(err.message, 'error');
          }
        });
      });
    } catch (err) {
      FC.toast(err.message, 'error');
      tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p>${FC.escapeHtml(err.message)}</p></div></td></tr>`;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    modalError.classList.remove('visible');

    const payload = {
      ingredient_name: nameInput.value.trim(),
      category: catInput.value,
      quantity: Number(qtyInput.value),
      unit: unitInput.value,
      expiry_date: expiryInput.value
    };

    if (!payload.ingredient_name) {
      modalError.textContent = 'Please enter an ingredient name.';
      modalError.classList.add('visible');
      return;
    }
    if (!Number.isFinite(payload.quantity) || payload.quantity <= 0) {
      modalError.textContent = 'Quantity must be greater than zero.';
      modalError.classList.add('visible');
      return;
    }
    if (!payload.expiry_date) {
      modalError.textContent = 'Please select an expiry date.';
      modalError.classList.add('visible');
      return;
    }

    const editId = editIdInput.value;
    saveBtn.disabled = true;
    saveBtn.textContent = editId ? 'Updating...' : 'Saving...';

    try {
      if (editId) {
        await FC.request(`/inventory/${editId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        FC.toast(`${payload.ingredient_name} updated!`, 'success');
      } else {
        await FC.request('/inventory', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        FC.toast(`${payload.ingredient_name} added to your fridge!`, 'success');
      }
      closeModal();
      loadInventory();
      loadMasterIngredients();
    } catch (err) {
      modalError.textContent = err.message;
      modalError.classList.add('visible');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = editId ? 'Update Ingredient' : 'Save Ingredient';
    }
  });

  let searchTimer = null;
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(loadInventory, 220);
  });
  categoryFilter.addEventListener('change', loadInventory);
  expiryFilter.addEventListener('change', loadInventory);

  loadMasterIngredients();
  loadInventory();
}
