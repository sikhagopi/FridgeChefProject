/**
 * FridgeChef Rule-Based Ingredient Matching Algorithm
 * ---------------------------------------------------
 * Pure JavaScript comparison — NO AI, NO machine learning, NO external APIs.
 *
 * Formula:
 *   Matching Percentage = (Available Required Ingredients / Total Required Ingredients) × 100
 */

function normalizeName(name) {
  return String(name || '').trim().toLowerCase();
}

/**
 * Calculates recipe match details against a user's fridge inventory.
 *
 * @param {Array} recipeIngredients - [{ ingredient_id, name, quantity, unit }]
 * @param {Array} userInventory     - [{ ingredient_id, ingredient_name }]
 * @returns {Object} match breakdown
 */
function calculateMatch(recipeIngredients = [], userInventory = []) {
  const availableIds = new Set();
  const availableNames = new Set();

  for (const item of userInventory) {
    if (item.ingredient_id !== undefined && item.ingredient_id !== null) {
      availableIds.add(Number(item.ingredient_id));
    }
    const name = item.ingredient_name || item.name;
    if (name) {
      availableNames.add(normalizeName(name));
    }
  }

  const availableIngredients = [];
  const missingIngredients = [];

  for (const reqIng of recipeIngredients) {
    const isAvailable =
      availableIds.has(Number(reqIng.ingredient_id)) ||
      availableNames.has(normalizeName(reqIng.name));

    const entry = {
      ingredient_id: reqIng.ingredient_id,
      name: reqIng.name,
      quantity: reqIng.quantity || '',
      unit: reqIng.unit || ''
    };

    if (isAvailable) {
      availableIngredients.push(entry);
    } else {
      missingIngredients.push(entry);
    }
  }

  const totalRequired = recipeIngredients.length;
  const availableCount = availableIngredients.length;
  const matchPercentage =
    totalRequired > 0 ? Math.round((availableCount / totalRequired) * 100) : 0;

  return {
    total_required: totalRequired,
    available_count: availableCount,
    missing_count: missingIngredients.length,
    match_percentage: matchPercentage,
    available_ingredients: availableIngredients,
    missing_ingredients: missingIngredients
  };
}

/**
 * Sorts matched recipes with the highest matching percentage first.
 * Tie-breakers: more available ingredients, fewer missing, then alphabetical.
 */
function sortByBestMatch(recipes) {
  return [...recipes].sort((a, b) => {
    if (b.match_percentage !== a.match_percentage) {
      return b.match_percentage - a.match_percentage;
    }
    if (b.available_count !== a.available_count) {
      return b.available_count - a.available_count;
    }
    if (a.missing_count !== b.missing_count) {
      return a.missing_count - b.missing_count;
    }
    return String(a.name).localeCompare(String(b.name));
  });
}

/**
 * Computes expiry warning metadata for a fridge inventory item.
 *
 * @param {string} expiryDateStr - 'YYYY-MM-DD'
 * @returns {Object} { days_until_expiry, expiry_status, expiry_label }
 */
function getExpiryInfo(expiryDateStr) {
  if (!expiryDateStr) {
    return {
      days_until_expiry: null,
      expiry_status: 'fresh',
      expiry_label: 'No date'
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [year, month, day] = String(expiryDateStr).slice(0, 10).split('-').map(Number);
  const expiry = new Date(year, month - 1, day);
  expiry.setHours(0, 0, 0, 0);

  const diffMs = expiry.getTime() - today.getTime();
  const days = Math.round(diffMs / (1000 * 60 * 60 * 24));

  if (days < 0) {
    const absDays = Math.abs(days);
    return {
      days_until_expiry: days,
      expiry_status: 'expired',
      expiry_label: absDays === 1 ? 'Expired 1 day ago' : `Expired ${absDays} days ago`
    };
  }
  if (days === 0) {
    return {
      days_until_expiry: 0,
      expiry_status: 'expiring_today',
      expiry_label: 'Expires today'
    };
  }
  if (days <= 3) {
    return {
      days_until_expiry: days,
      expiry_status: 'expiring_soon',
      expiry_label: days === 1 ? 'Expires tomorrow' : `Expires in ${days} days`
    };
  }
  return {
    days_until_expiry: days,
    expiry_status: 'fresh',
    expiry_label: `Fresh (${days} days left)`
  };
}

module.exports = {
  normalizeName,
  calculateMatch,
  sortByBestMatch,
  getExpiryInfo
};
