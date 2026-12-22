-- ============================================================================
-- FridgeChef - Sample Seed Data
-- Run AFTER schema.sql
--
-- Default Accounts:
--   Admin: admin@fridgechef.com  /  Admin@123
--   User : user@fridgechef.com   /  User@123
-- ============================================================================

USE fridgechef;

-- 1. USERS (real bcryptjs password hashes)
INSERT INTO users (full_name, email, password_hash, role) VALUES
('FridgeChef Admin', 'admin@fridgechef.com', '$2a$10$4TT/7HFt9BLXpTD/PRg5/uVSANJyiH.bmT6eDrJzonNdbZY5xjs/u', 'admin'),
('Ananya Nair', 'user@fridgechef.com', '$2a$10$RDHmt6enlCQOdMciwKj3kOOOP4KYR//RghUU99ZDB53IltUX/yJVu', 'user');

-- 2. CATEGORIES
INSERT INTO categories (name, description) VALUES
('Breakfast', 'Quick and nourishing morning meals to start your day.'),
('Lunch', 'Satisfying everyday midday dishes.'),
('Dinner', 'Wholesome, comforting meals for the evening.'),
('Salad', 'Crisp, fresh vegetable bowls with simple dressings.'),
('Snacks', 'Light bites and quick toast or sandwich ideas.'),
('Soup', 'Warm, soothing homemade soups.');

-- 3. MASTER INGREDIENTS CATALOG
INSERT INTO ingredients (name, default_category, default_unit) VALUES
('Egg', 'Eggs & Protein', 'pcs'),
('Onion', 'Vegetables', 'pcs'),
('Tomato', 'Vegetables', 'pcs'),
('Salt', 'Spices & Condiments', 'tsp'),
('Pepper', 'Spices & Condiments', 'tsp'),
('Bread', 'Grains & Bakery', 'slices'),
('Avocado', 'Fruits', 'pcs'),
('Lemon', 'Fruits', 'pcs'),
('Lettuce', 'Vegetables', 'cups'),
('Cucumber', 'Vegetables', 'pcs'),
('Carrot', 'Vegetables', 'pcs'),
('Olive Oil', 'Spices & Condiments', 'tbsp'),
('Broccoli', 'Vegetables', 'cups'),
('Bell Pepper', 'Vegetables', 'pcs'),
('Rice', 'Grains & Bakery', 'cups'),
('Garlic', 'Vegetables', 'pcs'),
('Ginger', 'Vegetables', 'pcs'),
('Soy Sauce', 'Spices & Condiments', 'tbsp'),
('Paneer', 'Dairy', 'g'),
('Green Chilli', 'Vegetables', 'pcs'),
('Turmeric', 'Spices & Condiments', 'tsp'),
('Cooking Oil', 'Spices & Condiments', 'tbsp'),
('Cilantro', 'Vegetables', 'bunch'),
('Basil', 'Vegetables', 'bunch'),
('Sourdough Bread', 'Grains & Bakery', 'slices');

-- 4. RECIPES (using local editorial food images in /assets/images/)
INSERT INTO recipes (category_id, name, description, image_url, prep_time, cook_time, servings, instructions, created_by) VALUES
(
  (SELECT category_id FROM categories WHERE name = 'Breakfast'),
  'Vegetable Omelette',
  'A fluffy, golden omelette packed with juicy tomatoes, sweet onions, and a hint of cracked pepper. Ready in just 10 minutes.',
  '/assets/images/vegetable-omelette.jpg',
  5, 6, 1,
  'Crack the eggs into a mixing bowl and whisk well with salt and pepper until light and frothy.
Finely chop the onion and dice the tomato into small, even pieces.
Heat a lightly oiled non-stick pan over medium heat and sauté the onion for 1–2 minutes until soft.
Add the diced tomato and cook for another minute until slightly softened.
Pour the whisked egg mixture evenly over the vegetables and tilt the pan gently.
Cook undisturbed for 2–3 minutes until the edges set, then fold the omelette in half and cook for 30 seconds more.
Slide onto a warm plate and serve immediately.',
  (SELECT user_id FROM users WHERE email = 'admin@fridgechef.com')
),
(
  (SELECT category_id FROM categories WHERE name = 'Breakfast'),
  'Avocado Toast',
  'Crisp toasted sourdough topped with creamy mashed avocado, bright lemon juice, flaky salt, and freshly cracked black pepper.',
  '/assets/images/avocado-toast.jpg',
  5, 3, 2,
  'Toast the bread slices until golden and crisp on the edges.
Slice the ripe avocado in half, remove the pit, and scoop the flesh into a small bowl.
Squeeze fresh lemon juice over the avocado and add a pinch of salt.
Mash gently with a fork to your preferred texture—smooth or lightly chunky.
Spread the mashed avocado generously over the warm toast slices.
Finish with freshly cracked black pepper and serve right away.',
  (SELECT user_id FROM users WHERE email = 'admin@fridgechef.com')
),
(
  (SELECT category_id FROM categories WHERE name = 'Salad'),
  'Fresh Garden Salad',
  'A crisp, refreshing bowl of crunchy lettuce, ripe tomatoes, cucumber, and shredded carrot tossed in a zesty lemon-olive oil dressing.',
  '/assets/images/garden-salad.jpg',
  10, 0, 2,
  'Wash and pat dry the lettuce leaves, then tear them into bite-sized pieces.
Dice the tomatoes, slice the cucumber into half-moons, and peel and grate the carrot.
Arrange the lettuce, tomato, cucumber, and carrot in a large serving bowl.
In a small cup, whisk together olive oil, fresh lemon juice, and salt to make the dressing.
Drizzle the dressing over the salad just before serving and toss gently to coat every leaf.',
  (SELECT user_id FROM users WHERE email = 'admin@fridgechef.com')
),
(
  (SELECT category_id FROM categories WHERE name = 'Dinner'),
  'Vegetable Stir Fry',
  'Vibrant crisp broccoli, sweet bell peppers, and tender carrots glazed in savoury garlic-ginger soy sauce over warm steamed rice.',
  '/assets/images/vegetable-stir-fry.jpg',
  12, 10, 2,
  'Cut the broccoli into small florets, thinly slice the bell pepper, and julienne the carrots.
Mince the garlic and grate the fresh ginger finely.
Cook rice according to package instructions and keep warm.
Heat oil in a wok or wide skillet over high heat and toss in garlic and ginger for 20 seconds until fragrant.
Add carrots and broccoli first; stir-fry for 3–4 minutes until bright and tender-crisp.
Toss in the bell pepper and pour in the soy sauce; cook for 2 more minutes while stirring continuously.
Spoon the glossy vegetables over warm steamed rice and serve hot.',
  (SELECT user_id FROM users WHERE email = 'admin@fridgechef.com')
),
(
  (SELECT category_id FROM categories WHERE name = 'Lunch'),
  'Paneer Bhurji',
  'Fragrant Indian spiced scrambled cottage cheese cooked with sweet onions, tangy tomatoes, green chilli, turmeric, and fresh cilantro.',
  '/assets/images/paneer-bhurji.jpg',
  10, 12, 2,
  'Crumble the fresh paneer with your hands or grate it coarsely and set aside.
Finely chop the onion, tomato, green chilli, and fresh cilantro leaves.
Heat cooking oil in a pan over medium heat and sauté the onion and green chilli until translucent.
Add the chopped tomato, turmeric powder, and salt; cook until the tomato softens and oil glistens.
Fold in the crumbled paneer and stir gently for 3–4 minutes on low heat so it stays soft and moist.
Turn off the heat, garnish generously with fresh cilantro, and serve warm with toast or flatbread.',
  (SELECT user_id FROM users WHERE email = 'admin@fridgechef.com')
),
(
  (SELECT category_id FROM categories WHERE name = 'Dinner'),
  'Mediterranean Harvest Bowl',
  'A simple rustic plate bringing together crusty sourdough, creamy avocado, juicy vine tomatoes, soft-boiled eggs, leafy greens, and fragrant basil.',
  '/assets/images/hero-kitchen.jpg',
  10, 8, 2,
  'Bring a small pot of water to a gentle boil and simmer the eggs for 7 minutes for jammy yolks; cool in cold water and peel.
Slice the vine tomatoes, halve the avocado, and arrange crisp lettuce greens in a wide shallow bowl.
Warm or lightly toast the sourdough bread slices and brush with a drizzle of olive oil.
Arrange the halved eggs, tomatoes, avocado, and torn basil leaves neatly over the greens.
Season generously with salt and a squeeze of fresh lemon juice, then serve alongside the warm bread.',
  (SELECT user_id FROM users WHERE email = 'admin@fridgechef.com')
);

-- 5. RECIPE_INGREDIENTS (Junction Table)
-- Vegetable Omelette (5 ingredients: Egg, Onion, Tomato, Salt, Pepper)
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
SELECT r.recipe_id, i.ingredient_id, v.qty, v.unit
FROM recipes r
JOIN (
  SELECT 'Egg' AS iname, '2' AS qty, 'pcs' AS unit UNION ALL
  SELECT 'Onion', '1', 'pcs' UNION ALL
  SELECT 'Tomato', '1', 'pcs' UNION ALL
  SELECT 'Salt', '0.5', 'tsp' UNION ALL
  SELECT 'Pepper', '0.25', 'tsp'
) v
JOIN ingredients i ON i.name = v.iname
WHERE r.name = 'Vegetable Omelette';

-- Avocado Toast (5 ingredients)
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
SELECT r.recipe_id, i.ingredient_id, v.qty, v.unit
FROM recipes r
JOIN (
  SELECT 'Bread' AS iname, '2' AS qty, 'slices' AS unit UNION ALL
  SELECT 'Avocado', '1', 'pcs' UNION ALL
  SELECT 'Lemon', '0.5', 'pcs' UNION ALL
  SELECT 'Salt', '0.25', 'tsp' UNION ALL
  SELECT 'Pepper', '0.25', 'tsp'
) v
JOIN ingredients i ON i.name = v.iname
WHERE r.name = 'Avocado Toast';

-- Fresh Garden Salad (6 ingredients)
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
SELECT r.recipe_id, i.ingredient_id, v.qty, v.unit
FROM recipes r
JOIN (
  SELECT 'Lettuce' AS iname, '2' AS qty, 'cups' AS unit UNION ALL
  SELECT 'Tomato', '2', 'pcs' UNION ALL
  SELECT 'Cucumber', '1', 'pcs' UNION ALL
  SELECT 'Carrot', '1', 'pcs' UNION ALL
  SELECT 'Olive Oil', '1.5', 'tbsp' UNION ALL
  SELECT 'Lemon', '0.5', 'pcs'
) v
JOIN ingredients i ON i.name = v.iname
WHERE r.name = 'Fresh Garden Salad';

-- Vegetable Stir Fry (7 ingredients)
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
SELECT r.recipe_id, i.ingredient_id, v.qty, v.unit
FROM recipes r
JOIN (
  SELECT 'Rice' AS iname, '1' AS qty, 'cups' AS unit UNION ALL
  SELECT 'Broccoli', '1', 'cups' UNION ALL
  SELECT 'Bell Pepper', '1', 'pcs' UNION ALL
  SELECT 'Carrot', '1', 'pcs' UNION ALL
  SELECT 'Garlic', '3', 'pcs' UNION ALL
  SELECT 'Ginger', '1', 'pcs' UNION ALL
  SELECT 'Soy Sauce', '2', 'tbsp'
) v
JOIN ingredients i ON i.name = v.iname
WHERE r.name = 'Vegetable Stir Fry';

-- Paneer Bhurji (8 ingredients)
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
SELECT r.recipe_id, i.ingredient_id, v.qty, v.unit
FROM recipes r
JOIN (
  SELECT 'Paneer' AS iname, '200' AS qty, 'g' AS unit UNION ALL
  SELECT 'Onion', '1', 'pcs' UNION ALL
  SELECT 'Tomato', '2', 'pcs' UNION ALL
  SELECT 'Green Chilli', '1', 'pcs' UNION ALL
  SELECT 'Turmeric', '0.5', 'tsp' UNION ALL
  SELECT 'Salt', '0.75', 'tsp' UNION ALL
  SELECT 'Cooking Oil', '1', 'tbsp' UNION ALL
  SELECT 'Cilantro', '0.25', 'bunch'
) v
JOIN ingredients i ON i.name = v.iname
WHERE r.name = 'Paneer Bhurji';

-- Mediterranean Harvest Bowl (7 ingredients)
INSERT INTO recipe_ingredients (recipe_id, ingredient_id, quantity, unit)
SELECT r.recipe_id, i.ingredient_id, v.qty, v.unit
FROM recipes r
JOIN (
  SELECT 'Egg' AS iname, '2' AS qty, 'pcs' AS unit UNION ALL
  SELECT 'Tomato', '2', 'pcs' UNION ALL
  SELECT 'Avocado', '1', 'pcs' UNION ALL
  SELECT 'Lettuce', '2', 'cups' UNION ALL
  SELECT 'Basil', '0.25', 'bunch' UNION ALL
  SELECT 'Olive Oil', '1', 'tbsp' UNION ALL
  SELECT 'Salt', '0.5', 'tsp'
) v
JOIN ingredients i ON i.name = v.iname
WHERE r.name = 'Mediterranean Harvest Bowl';

-- 6. SAMPLE FRIDGE INVENTORY FOR DEMO USER (user@fridgechef.com)
-- Note: Has Egg, Onion, Tomato, Salt (4 of 5 for Vegetable Omelette -> EXACT 80% Match!)
-- Also includes items expiring in 1–2 days so expiry warning badges show immediately.
INSERT INTO fridge_inventory (user_id, ingredient_id, category, quantity, unit, expiry_date)
SELECT u.user_id, i.ingredient_id, v.cat, v.qty, v.unit, DATE_ADD(CURDATE(), INTERVAL v.days DAY)
FROM users u
JOIN (
  SELECT 'Egg' AS iname, 'Eggs & Protein' AS cat, 6 AS qty, 'pcs' AS unit, 5 AS days UNION ALL
  SELECT 'Onion', 'Vegetables', 4, 'pcs', 14 UNION ALL
  SELECT 'Tomato', 'Vegetables', 5, 'pcs', 2 UNION ALL
  SELECT 'Salt', 'Spices & Condiments', 1, 'pack', 180 UNION ALL
  SELECT 'Avocado', 'Fruits', 2, 'pcs', 1 UNION ALL
  SELECT 'Bread', 'Grains & Bakery', 8, 'slices', 4 UNION ALL
  SELECT 'Lemon', 'Fruits', 3, 'pcs', 9 UNION ALL
  SELECT 'Lettuce', 'Vegetables', 1, 'bunch', 2 UNION ALL
  SELECT 'Cucumber', 'Vegetables', 2, 'pcs', 6 UNION ALL
  SELECT 'Carrot', 'Vegetables', 4, 'pcs', 10 UNION ALL
  SELECT 'Olive Oil', 'Spices & Condiments', 250, 'ml', 120 UNION ALL
  SELECT 'Paneer', 'Dairy', 200, 'g', 3 UNION ALL
  SELECT 'Garlic', 'Vegetables', 1, 'pack', 20 UNION ALL
  SELECT 'Rice', 'Grains & Bakery', 2, 'kg', 150
) v
JOIN ingredients i ON i.name = v.iname
WHERE u.email = 'user@fridgechef.com';

-- 7. SAMPLE FAVOURITES FOR DEMO USER
INSERT INTO favourites (user_id, recipe_id)
SELECT u.user_id, r.recipe_id
FROM users u
JOIN recipes r ON r.name IN ('Vegetable Omelette', 'Avocado Toast')
WHERE u.email = 'user@fridgechef.com';
