const express = require('express');
const { pool } = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { calculateMatch } = require('../utils/matcher');

const router = express.Router();

// GET /api/favourites
router.get('/', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;

    const [rows] = await pool.query(
      `SELECT f.favourite_id, f.saved_at,
              r.recipe_id, r.name, r.description, r.image_url, r.prep_time, r.cook_time,
              r.servings, r.category_id, c.name AS category_name
       FROM favourites f
       INNER JOIN recipes r ON f.recipe_id = r.recipe_id
       LEFT JOIN categories c ON r.category_id = c.category_id
       WHERE f.user_id = ?
       ORDER BY f.saved_at DESC`,
      [userId]
    );

    const [invRows] = await pool.query(
      `SELECT fi.ingredient_id, i.name AS ingredient_name
       FROM fridge_inventory fi
       INNER JOIN ingredients i ON fi.ingredient_id = i.ingredient_id
       WHERE fi.user_id = ?`,
      [userId]
    );

    const [allRecipeIngs] = await pool.query(
      `SELECT ri.recipe_id, ri.ingredient_id, i.name, ri.quantity, ri.unit
       FROM recipe_ingredients ri
       INNER JOIN ingredients i ON ri.ingredient_id = i.ingredient_id`
    );

    const ingByRecipe = {};
    for (const ri of allRecipeIngs) {
      if (!ingByRecipe[ri.recipe_id]) ingByRecipe[ri.recipe_id] = [];
      ingByRecipe[ri.recipe_id].push(ri);
    }

    const favourites = rows.map((r) => {
      const reqIngs = ingByRecipe[r.recipe_id] || [];
      return {
        ...r,
        ...calculateMatch(reqIngs, invRows),
        is_favourite: true
      };
    });

    return res.json({ success: true, favourites });
  } catch (err) {
    console.error('[FAVOURITES GET]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to load favourite recipes.'
    });
  }
});

// POST /api/favourites/:recipeId
router.post('/:recipeId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const recipeId = Number(req.params.recipeId);

    const [recipeExists] = await pool.query(
      'SELECT recipe_id, name FROM recipes WHERE recipe_id = ? LIMIT 1',
      [recipeId]
    );
    if (recipeExists.length === 0) {
      return res.status(404).json({ success: false, message: 'Recipe not found.' });
    }

    await pool.query(
      'INSERT IGNORE INTO favourites (user_id, recipe_id) VALUES (?, ?)',
      [userId, recipeId]
    );

    return res.status(201).json({
      success: true,
      message: `${recipeExists[0].name} saved to favourites!`
    });
  } catch (err) {
    console.error('[FAVOURITES POST]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to add recipe to favourites.'
    });
  }
});

// DELETE /api/favourites/:recipeId
router.delete('/:recipeId', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.user_id;
    const recipeId = Number(req.params.recipeId);

    await pool.query(
      'DELETE FROM favourites WHERE user_id = ? AND recipe_id = ?',
      [userId, recipeId]
    );

    return res.json({
      success: true,
      message: 'Recipe removed from favourites.'
    });
  } catch (err) {
    console.error('[FAVOURITES DELETE]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to remove recipe from favourites.'
    });
  }
});

module.exports = router;
