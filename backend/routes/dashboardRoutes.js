const express = require('express');
const { pool } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { calculateMatch, sortByBestMatch, getExpiryInfo } = require('../utils/matcher');

const router = express.Router();

// GET /api/dashboard
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    // 1. User's fridge inventory
    const [inventoryRows] = await pool.query(
      `SELECT fi.inventory_id, fi.ingredient_id, i.name AS ingredient_name,
              fi.category, fi.quantity, fi.unit, fi.expiry_date, fi.added_at
       FROM fridge_inventory fi
       INNER JOIN ingredients i ON fi.ingredient_id = i.ingredient_id
       WHERE fi.user_id = ?
       ORDER BY fi.added_at DESC`,
      [userId]
    );

    const enrichedInventory = inventoryRows.map((item) => ({
      ...item,
      ...getExpiryInfo(item.expiry_date)
    }));

    const expiringSoonCount = enrichedInventory.filter(
      (i) => i.expiry_status === 'expiring_soon' || i.expiry_status === 'expiring_today' || i.expiry_status === 'expired'
    ).length;

    const recentIngredients = enrichedInventory.slice(0, 6);

    // 2. Total recipes & user favourites
    const [[recipeCountRow]] = await pool.query('SELECT COUNT(*) AS total FROM recipes');
    const [[favCountRow]] = await pool.query(
      'SELECT COUNT(*) AS total FROM favourites WHERE user_id = ?',
      [userId]
    );

    // 3. Top recommended recipes using rule-based matching
    const [recipes] = await pool.query(
      `SELECT r.recipe_id, r.name, r.description, r.image_url, r.prep_time, r.cook_time,
              r.servings, r.category_id, c.name AS category_name
       FROM recipes r
       LEFT JOIN categories c ON r.category_id = c.category_id`
    );

    const [recipeIngredients] = await pool.query(
      `SELECT ri.recipe_id, ri.ingredient_id, i.name, ri.quantity, ri.unit
       FROM recipe_ingredients ri
       INNER JOIN ingredients i ON ri.ingredient_id = i.ingredient_id`
    );

    const [favRows] = await pool.query(
      'SELECT recipe_id FROM favourites WHERE user_id = ?',
      [userId]
    );
    const favSet = new Set(favRows.map((f) => f.recipe_id));

    const ingByRecipe = {};
    for (const ri of recipeIngredients) {
      if (!ingByRecipe[ri.recipe_id]) ingByRecipe[ri.recipe_id] = [];
      ingByRecipe[ri.recipe_id].push(ri);
    }

    const matched = recipes.map((r) => {
      const reqIngs = ingByRecipe[r.recipe_id] || [];
      const match = calculateMatch(reqIngs, inventoryRows);
      return {
        ...r,
        ...match,
        is_favourite: favSet.has(r.recipe_id)
      };
    });

    const recommendedRecipes = sortByBestMatch(matched).slice(0, 6);
    const expiringItems = enrichedInventory
      .filter((i) => i.expiry_status !== 'fresh')
      .sort((a, b) => a.days_until_expiry - b.days_until_expiry)
      .slice(0, 5);

    return res.json({
      success: true,
      stats: {
        total_ingredients: enrichedInventory.length,
        total_recipes: recipeCountRow.total,
        total_favourites: favCountRow.total,
        expiring_soon: expiringSoonCount
      },
      recent_ingredients: recentIngredients,
      expiring_items: expiringItems,
      recommended_recipes: recommendedRecipes
    });
  } catch (err) {
    console.error('[DASHBOARD]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to load dashboard data.'
    });
  }
});

module.exports = router;
