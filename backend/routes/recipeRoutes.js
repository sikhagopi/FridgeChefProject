const express = require('express');
const { pool } = require('../config/db');
const { optionalAuth } = require('../middleware/auth');
const { calculateMatch, sortByBestMatch } = require('../utils/matcher');

const router = express.Router();

// GET /api/recipes
// Returns all recipes scored by the rule-based ingredient matching algorithm
// sorted with the highest matching percentage first.
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { search, category_id, min_match } = req.query;
    const userId = req.user ? req.user.user_id : null;

    let sql = `
      SELECT r.recipe_id, r.name, r.description, r.image_url, r.prep_time, r.cook_time,
             r.servings, r.category_id, c.name AS category_name, r.created_at
      FROM recipes r
      LEFT JOIN categories c ON r.category_id = c.category_id
      WHERE 1=1
    `;
    const params = [];

    if (search && search.trim()) {
      sql += ' AND (LOWER(r.name) LIKE LOWER(?) OR LOWER(r.description) LIKE LOWER(?))';
      const term = `%${search.trim()}%`;
      params.push(term, term);
    }
    if (category_id && category_id !== 'all') {
      sql += ' AND r.category_id = ?';
      params.push(Number(category_id));
    }

    const [recipes] = await pool.query(sql, params);

    const [recipeIngredients] = await pool.query(
      `SELECT ri.recipe_id, ri.ingredient_id, i.name, ri.quantity, ri.unit
       FROM recipe_ingredients ri
       INNER JOIN ingredients i ON ri.ingredient_id = i.ingredient_id
       ORDER BY i.name ASC`
    );

    const ingByRecipe = {};
    for (const ri of recipeIngredients) {
      if (!ingByRecipe[ri.recipe_id]) ingByRecipe[ri.recipe_id] = [];
      ingByRecipe[ri.recipe_id].push(ri);
    }

    let userInventory = [];
    let favSet = new Set();

    if (userId) {
      const [invRows] = await pool.query(
        `SELECT fi.ingredient_id, i.name AS ingredient_name
         FROM fridge_inventory fi
         INNER JOIN ingredients i ON fi.ingredient_id = i.ingredient_id
         WHERE fi.user_id = ?`,
        [userId]
      );
      userInventory = invRows;

      const [favRows] = await pool.query(
        'SELECT recipe_id FROM favourites WHERE user_id = ?',
        [userId]
      );
      favSet = new Set(favRows.map((f) => f.recipe_id));
    }

    let results = recipes.map((r) => {
      const reqIngs = ingByRecipe[r.recipe_id] || [];
      const match = calculateMatch(reqIngs, userInventory);
      return {
        ...r,
        required_ingredients: reqIngs,
        ...match,
        is_favourite: favSet.has(r.recipe_id)
      };
    });

    if (min_match !== undefined && min_match !== '' && Number(min_match) > 0) {
      results = results.filter((r) => r.match_percentage >= Number(min_match));
    }

    const sorted = sortByBestMatch(results);

    return res.json({
      success: true,
      has_inventory: userInventory.length > 0,
      recipes: sorted
    });
  } catch (err) {
    console.error('[RECIPES GET]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to load recipes.'
    });
  }
});

// GET /api/recipes/:id
// Returns full recipe details with available/missing ingredient breakdown
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const recipeId = Number(req.params.id);
    const userId = req.user ? req.user.user_id : null;

    const [rows] = await pool.query(
      `SELECT r.recipe_id, r.name, r.description, r.image_url, r.prep_time, r.cook_time,
              r.servings, r.instructions, r.category_id, c.name AS category_name, r.created_at
       FROM recipes r
       LEFT JOIN categories c ON r.category_id = c.category_id
       WHERE r.recipe_id = ? LIMIT 1`,
      [recipeId]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Recipe not found.'
      });
    }

    const recipe = rows[0];
    const [reqIngs] = await pool.query(
      `SELECT ri.ingredient_id, i.name, ri.quantity, ri.unit
       FROM recipe_ingredients ri
       INNER JOIN ingredients i ON ri.ingredient_id = i.ingredient_id
       WHERE ri.recipe_id = ?
       ORDER BY i.name ASC`,
      [recipeId]
    );

    let userInventory = [];
    let isFavourite = false;

    if (userId) {
      const [invRows] = await pool.query(
        `SELECT fi.ingredient_id, i.name AS ingredient_name
         FROM fridge_inventory fi
         INNER JOIN ingredients i ON fi.ingredient_id = i.ingredient_id
         WHERE fi.user_id = ?`,
        [userId]
      );
      userInventory = invRows;

      const [favRows] = await pool.query(
        'SELECT favourite_id FROM favourites WHERE user_id = ? AND recipe_id = ? LIMIT 1',
        [userId, recipeId]
      );
      isFavourite = favRows.length > 0;
    }

    const match = calculateMatch(reqIngs, userInventory);
    const steps = String(recipe.instructions || '')
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);

    return res.json({
      success: true,
      recipe: {
        ...recipe,
        required_ingredients: reqIngs,
        steps,
        ...match,
        is_favourite: isFavourite
      }
    });
  } catch (err) {
    console.error('[RECIPE DETAIL]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to load recipe details.'
    });
  }
});

module.exports = router;
