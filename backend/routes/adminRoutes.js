const express = require('express');
const { pool } = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Protect all admin routes
router.use(authenticateToken, requireAdmin);

async function resolveIngredientId(conn, rawName, unit) {
  const cleanName = String(rawName || '').trim();
  const [existing] = await conn.query(
    'SELECT ingredient_id FROM ingredients WHERE LOWER(name) = LOWER(?) LIMIT 1',
    [cleanName]
  );
  if (existing.length > 0) return existing[0].ingredient_id;

  const formatted = cleanName
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
  const [inserted] = await conn.query(
    'INSERT INTO ingredients (name, default_category, default_unit) VALUES (?, ?, ?)',
    [formatted, 'Other', unit || 'pcs']
  );
  return inserted.insertId;
}

// GET /api/admin/stats
router.get('/stats', async (req, res) => {
  try {
    const [[users]] = await pool.query('SELECT COUNT(*) AS count FROM users');
    const [[recipes]] = await pool.query('SELECT COUNT(*) AS count FROM recipes');
    const [[categories]] = await pool.query('SELECT COUNT(*) AS count FROM categories');
    const [[ingredients]] = await pool.query('SELECT COUNT(*) AS count FROM ingredients');
    return res.json({
      success: true,
      stats: {
        total_users: users.count,
        total_recipes: recipes.count,
        total_categories: categories.count,
        total_ingredients: ingredients.count
      }
    });
  } catch (err) {
    console.error('[ADMIN STATS]', err);
    return res.status(500).json({ success: false, message: 'Failed to load admin statistics.' });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const [users] = await pool.query(
      `SELECT u.user_id, u.full_name, u.email, u.role, u.created_at,
              (SELECT COUNT(*) FROM fridge_inventory fi WHERE fi.user_id = u.user_id) AS inventory_count,
              (SELECT COUNT(*) FROM favourites f WHERE f.user_id = u.user_id) AS favourites_count
       FROM users u
       ORDER BY u.created_at DESC`
    );
    return res.json({ success: true, users });
  } catch (err) {
    console.error('[ADMIN USERS]', err);
    return res.status(500).json({ success: false, message: 'Failed to load users.' });
  }
});

// GET /api/admin/recipes
router.get('/recipes', async (req, res) => {
  try {
    const [recipes] = await pool.query(
      `SELECT r.recipe_id, r.name, r.description, r.image_url, r.prep_time, r.cook_time,
              r.servings, r.instructions, r.category_id, c.name AS category_name, r.created_at
       FROM recipes r
       LEFT JOIN categories c ON r.category_id = c.category_id
       ORDER BY r.created_at DESC`
    );

    const [ings] = await pool.query(
      `SELECT ri.recipe_id, ri.ingredient_id, i.name, ri.quantity, ri.unit
       FROM recipe_ingredients ri
       INNER JOIN ingredients i ON ri.ingredient_id = i.ingredient_id
       ORDER BY i.name ASC`
    );

    const ingMap = {};
    for (const ing of ings) {
      if (!ingMap[ing.recipe_id]) ingMap[ing.recipe_id] = [];
      ingMap[ing.recipe_id].push(ing);
    }

    const data = recipes.map((r) => ({
      ...r,
      ingredients: ingMap[r.recipe_id] || []
    }));

    return res.json({ success: true, recipes: data });
  } catch (err) {
    console.error('[ADMIN RECIPES GET]', err);
    return res.status(500).json({ success: false, message: 'Failed to load recipes.' });
  }
});

// POST /api/admin/recipes
router.post('/recipes', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const image_url = String(req.body.image_url || '/assets/images/hero-kitchen.jpg').trim();
    const category_id = req.body.category_id ? Number(req.body.category_id) : null;
    const prep_time = Number(req.body.prep_time) || 10;
    const cook_time = Number(req.body.cook_time) || 15;
    const servings = Number(req.body.servings) || 2;
    const instructions = String(req.body.instructions || '').trim();
    const ingredients = Array.isArray(req.body.ingredients) ? req.body.ingredients : [];

    if (!name || !description || !instructions) {
      return res.status(400).json({
        success: false,
        message: 'Recipe name, description, and instructions are required.'
      });
    }
    const validIngredients = ingredients.filter((i) => i && String(i.name || '').trim());
    if (validIngredients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please add at least one required ingredient.'
      });
    }

    await conn.beginTransaction();

    const [insertRes] = await conn.query(
      `INSERT INTO recipes (category_id, name, description, image_url, prep_time, cook_time, servings, instructions, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [category_id, name, description, image_url, prep_time, cook_time, servings, instructions, req.user.user_id]
    );
    const recipeId = insertRes.insertId;

    const seenIds = new Set();
    for (const ing of validIngredients) {
      const ingId = await resolveIngredientId(conn, ing.name, ing.unit);
      if (seenIds.has(ingId)) continue;
      seenIds.add(ingId);
      await conn.query(
        'INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) VALUES (?, ?, ?, ?)',
        [recipeId, ingId, String(ing.quantity || '').trim(), String(ing.unit || '').trim()]
      );
    }

    await conn.commit();
    return res.status(201).json({
      success: true,
      message: `Recipe "${name}" created successfully!`,
      recipe_id: recipeId
    });
  } catch (err) {
    await conn.rollback();
    console.error('[ADMIN RECIPES POST]', err);
    return res.status(500).json({ success: false, message: 'Failed to create recipe.' });
  } finally {
    conn.release();
  }
});

// PUT /api/admin/recipes/:id
router.put('/recipes/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const recipeId = Number(req.params.id);
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();
    const image_url = String(req.body.image_url || '/assets/images/hero-kitchen.jpg').trim();
    const category_id = req.body.category_id ? Number(req.body.category_id) : null;
    const prep_time = Number(req.body.prep_time) || 10;
    const cook_time = Number(req.body.cook_time) || 15;
    const servings = Number(req.body.servings) || 2;
    const instructions = String(req.body.instructions || '').trim();
    const ingredients = Array.isArray(req.body.ingredients) ? req.body.ingredients : [];

    if (!name || !description || !instructions) {
      return res.status(400).json({
        success: false,
        message: 'Recipe name, description, and instructions are required.'
      });
    }
    const validIngredients = ingredients.filter((i) => i && String(i.name || '').trim());
    if (validIngredients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one required ingredient.'
      });
    }

    await conn.beginTransaction();

    const [check] = await conn.query('SELECT recipe_id FROM recipes WHERE recipe_id = ? LIMIT 1', [recipeId]);
    if (check.length === 0) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Recipe not found.' });
    }

    await conn.query(
      `UPDATE recipes
       SET category_id = ?, name = ?, description = ?, image_url = ?, prep_time = ?, cook_time = ?, servings = ?, instructions = ?
       WHERE recipe_id = ?`,
      [category_id, name, description, image_url, prep_time, cook_time, servings, instructions, recipeId]
    );

    await conn.query('DELETE FROM recipe_ingredients WHERE recipe_id = ?', [recipeId]);

    const seenIds = new Set();
    for (const ing of validIngredients) {
      const ingId = await resolveIngredientId(conn, ing.name, ing.unit);
      if (seenIds.has(ingId)) continue;
      seenIds.add(ingId);
      await conn.query(
        'INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit) VALUES (?, ?, ?, ?)',
        [recipeId, ingId, String(ing.quantity || '').trim(), String(ing.unit || '').trim()]
      );
    }

    await conn.commit();
    return res.json({
      success: true,
      message: `Recipe "${name}" updated successfully!`
    });
  } catch (err) {
    await conn.rollback();
    console.error('[ADMIN RECIPES PUT]', err);
    return res.status(500).json({ success: false, message: 'Failed to update recipe.' });
  } finally {
    conn.release();
  }
});

// DELETE /api/admin/recipes/:id
router.delete('/recipes/:id', async (req, res) => {
  try {
    const recipeId = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM recipes WHERE recipe_id = ?', [recipeId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Recipe not found.' });
    }
    return res.json({ success: true, message: 'Recipe deleted successfully.' });
  } catch (err) {
    console.error('[ADMIN RECIPES DELETE]', err);
    return res.status(500).json({ success: false, message: 'Failed to delete recipe.' });
  }
});

// POST /api/admin/categories
router.post('/categories', async (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();

    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }

    const [result] = await pool.query(
      'INSERT INTO categories (name, description) VALUES (?, ?)',
      [name, description || null]
    );
    return res.status(201).json({
      success: true,
      message: `Category "${name}" added!`,
      category: { category_id: result.insertId, name, description }
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'A category with that name already exists.' });
    }
    console.error('[ADMIN CATEGORIES POST]', err);
    return res.status(500).json({ success: false, message: 'Failed to create category.' });
  }
});

// PUT /api/admin/categories/:id
router.put('/categories/:id', async (req, res) => {
  try {
    const categoryId = Number(req.params.id);
    const name = String(req.body.name || '').trim();
    const description = String(req.body.description || '').trim();

    if (!name) {
      return res.status(400).json({ success: false, message: 'Category name is required.' });
    }

    const [result] = await pool.query(
      'UPDATE categories SET name = ?, description = ? WHERE category_id = ?',
      [name, description || null, categoryId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }

    return res.json({ success: true, message: `Category "${name}" updated!` });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Another category already uses this name.' });
    }
    console.error('[ADMIN CATEGORIES PUT]', err);
    return res.status(500).json({ success: false, message: 'Failed to update category.' });
  }
});

// DELETE /api/admin/categories/:id
router.delete('/categories/:id', async (req, res) => {
  try {
    const categoryId = Number(req.params.id);
    const [result] = await pool.query('DELETE FROM categories WHERE category_id = ?', [categoryId]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Category not found.' });
    }
    return res.json({ success: true, message: 'Category deleted successfully.' });
  } catch (err) {
    console.error('[ADMIN CATEGORIES DELETE]', err);
    return res.status(500).json({ success: false, message: 'Failed to delete category.' });
  }
});

module.exports = router;
