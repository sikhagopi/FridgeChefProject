const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

// GET /api/categories (public category list for filters & forms)
router.get('/', async (req, res) => {
  try {
    const [categories] = await pool.query(
      `SELECT c.category_id, c.name, c.description, c.created_at,
              COUNT(r.recipe_id) AS recipe_count
       FROM categories c
       LEFT JOIN recipes r ON r.category_id = c.category_id
       GROUP BY c.category_id
       ORDER BY c.name ASC`
    );
    return res.json({ success: true, categories });
  } catch (err) {
    console.error('[CATEGORIES GET]', err);
    return res.status(500).json({
      success: false,
      message: 'Failed to load categories.'
    });
  }
});

module.exports = router;
