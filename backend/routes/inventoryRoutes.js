const express = require('express');
const { pool } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { getExpiryInfo } = require('../utils/matcher');

const router = express.Router();

// Helper: find existing ingredient by name (case-insensitive) or insert new master ingredient
async function findOrCreateIngredient(name, category, unit) {
  const cleanName = String(name || '').trim();
  const [existing] = await pool.query(
    'SELECT ingredient_id, name FROM ingredients WHERE LOWER(name) = LOWER(?) LIMIT 1',
    [cleanName]
  );
  if (existing.length > 0) {
    return existing[0].ingredient_id;
  }

  // Title-case nicely for newly created custom ingredients
  const formattedName = cleanName
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

  const [result] = await pool.query(
    'INSERT INTO ingredients (name, default_category, default_unit) VALUES (?, ?, ?)',
    [formattedName, category || 'Other', unit || 'pcs']
  );
  return result.insertId;
}

// GET /api/inventory/ingredients-list  (master catalog for autocomplete)
router.get('/ingredients-list', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT ingredient_id, name, default_category, default_unit FROM ingredients ORDER BY name ASC'
    );
    return res.json({ success: true, ingredients: rows });
  } catch (err) {
    console.error('[INGREDIENTS LIST]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch ingredients list.'
    });
  }
});

// GET /api/inventory  (current user's fridge items)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const { search, category, expiry } = req.query;

    let sql = `
      SELECT fi.inventory_id, fi.ingredient_id, i.name AS ingredient_name,
             fi.category, fi.quantity, fi.unit, fi.expiry_date, fi.added_at, fi.updated_at
      FROM fridge_inventory fi
      INNER JOIN ingredients i ON fi.ingredient_id = i.ingredient_id
      WHERE fi.user_id = ?
    `;
    const params = [userId];

    if (search && search.trim()) {
      sql += ' AND LOWER(i.name) LIKE LOWER(?)';
      params.push(`%${search.trim()}%`);
    }
    if (category && category !== 'all') {
      sql += ' AND fi.category = ?';
      params.push(category);
    }

    sql += ' ORDER BY fi.expiry_date ASC, fi.added_at DESC';

    const [rows] = await pool.query(sql, params);
    let items = rows.map((item) => ({
      ...item,
      ...getExpiryInfo(item.expiry_date)
    }));

    if (expiry === 'warning') {
      items = items.filter((i) => i.expiry_status !== 'fresh');
    } else if (expiry === 'fresh') {
      items = items.filter((i) => i.expiry_status === 'fresh');
    } else if (expiry === 'expired') {
      items = items.filter((i) => i.expiry_status === 'expired');
    }

    return res.json({
      success: true,
      items
    });
  } catch (err) {
    console.error('[INVENTORY GET]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to load fridge inventory.'
    });
  }
});

// POST /api/inventory  (add ingredient to fridge)
router.post('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const ingredient_name = String(req.body.ingredient_name || '').trim();
    const category = String(req.body.category || 'Other').trim();
    const quantity = Number(req.body.quantity);
    const unit = String(req.body.unit || 'pcs').trim();
    const expiry_date = String(req.body.expiry_date || '').trim();

    if (!ingredient_name) {
      return res.status(400).json({ success: false, message: 'Ingredient name is required.' });
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be a positive number.' });
    }
    if (!unit) {
      return res.status(400).json({ success: false, message: 'Unit is required.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry_date)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid expiry date.' });
    }

    const ingredient_id = await findOrCreateIngredient(ingredient_name, category, unit);

    const [result] = await pool.query(
      `INSERT INTO fridge_inventory (user_id, ingredient_id, category, quantity, unit, expiry_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, ingredient_id, category, quantity, unit, expiry_date]
    );

    const [[created]] = await pool.query(
      `SELECT fi.inventory_id, fi.ingredient_id, i.name AS ingredient_name,
              fi.category, fi.quantity, fi.unit, fi.expiry_date, fi.added_at
       FROM fridge_inventory fi
       INNER JOIN ingredients i ON fi.ingredient_id = i.ingredient_id
       WHERE fi.inventory_id = ?`,
      [result.insertId]
    );

    return res.status(201).json({
      success: true,
      message: `${created.ingredient_name} added to your fridge!`,
      item: { ...created, ...getExpiryInfo(created.expiry_date) }
    });
  } catch (err) {
    console.error('[INVENTORY POST]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to add ingredient.'
    });
  }
});

// PUT /api/inventory/:id  (edit ingredient)
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const inventoryId = Number(req.params.id);

    const [existing] = await pool.query(
      'SELECT inventory_id FROM fridge_inventory WHERE inventory_id = ? AND user_id = ? LIMIT 1',
      [inventoryId, userId]
    );
    if (existing.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ingredient not found in your fridge.'
      });
    }

    const ingredient_name = String(req.body.ingredient_name || '').trim();
    const category = String(req.body.category || 'Other').trim();
    const quantity = Number(req.body.quantity);
    const unit = String(req.body.unit || 'pcs').trim();
    const expiry_date = String(req.body.expiry_date || '').trim();

    if (!ingredient_name) {
      return res.status(400).json({ success: false, message: 'Ingredient name is required.' });
    }
    if (!Number.isFinite(quantity) || quantity <= 0) {
      return res.status(400).json({ success: false, message: 'Quantity must be a positive number.' });
    }
    if (!unit) {
      return res.status(400).json({ success: false, message: 'Unit is required.' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry_date)) {
      return res.status(400).json({ success: false, message: 'Please provide a valid expiry date.' });
    }

    const ingredient_id = await findOrCreateIngredient(ingredient_name, category, unit);

    await pool.query(
      `UPDATE fridge_inventory
       SET ingredient_id = ?, category = ?, quantity = ?, unit = ?, expiry_date = ?
       WHERE inventory_id = ? AND user_id = ?`,
      [ingredient_id, category, quantity, unit, expiry_date, inventoryId, userId]
    );

    const [[updated]] = await pool.query(
      `SELECT fi.inventory_id, fi.ingredient_id, i.name AS ingredient_name,
              fi.category, fi.quantity, fi.unit, fi.expiry_date, fi.added_at, fi.updated_at
       FROM fridge_inventory fi
       INNER JOIN ingredients i ON fi.ingredient_id = i.ingredient_id
       WHERE fi.inventory_id = ?`,
      [inventoryId]
    );

    return res.json({
      success: true,
      message: `${updated.ingredient_name} updated successfully!`,
      item: { ...updated, ...getExpiryInfo(updated.expiry_date) }
    });
  } catch (err) {
    console.error('[INVENTORY PUT]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to update ingredient.'
    });
  }
});

// DELETE /api/inventory/:id  (delete ingredient)
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const inventoryId = Number(req.params.id);

    const [result] = await pool.query(
      'DELETE FROM fridge_inventory WHERE inventory_id = ? AND user_id = ?',
      [inventoryId, userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({
        success: false,
        message: 'Ingredient not found in your fridge.'
      });
    }

    return res.json({
      success: true,
      message: 'Ingredient removed from your fridge.'
    });
  } catch (err) {
    console.error('[INVENTORY DELETE]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to delete ingredient.'
    });
  }
});

module.exports = router;
