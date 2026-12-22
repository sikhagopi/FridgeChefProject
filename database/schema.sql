-- ============================================================================
-- FridgeChef - Smart Recipe Recommendation System
-- Database Schema (MySQL 8.0+)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS fridgechef
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fridgechef;

-- Drop tables in reverse dependency order for clean re-initialization
DROP TABLE IF EXISTS favourites;
DROP TABLE IF EXISTS recipe_ingredients;
DROP TABLE IF EXISTS fridge_inventory;
DROP TABLE IF EXISTS recipes;
DROP TABLE IF EXISTS ingredients;
DROP TABLE IF EXISTS categories;
DROP TABLE IF EXISTS users;

-- 1. USERS
CREATE TABLE users (
  user_id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_users_email (email),
  INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- 2. CATEGORIES
CREATE TABLE categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 3. INGREDIENTS (Master catalog of ingredients)
CREATE TABLE ingredients (
  ingredient_id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  default_category VARCHAR(60) NOT NULL DEFAULT 'Other',
  default_unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_ingredients_name (name)
) ENGINE=InnoDB;

-- 4. FRIDGE INVENTORY (Ingredients currently inside each user's fridge)
CREATE TABLE fridge_inventory (
  inventory_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  ingredient_id INT NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Other',
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1.00,
  unit VARCHAR(30) NOT NULL DEFAULT 'pcs',
  expiry_date DATE NOT NULL,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_inventory_user
    FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_inventory_ingredient
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(ingredient_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_inventory_user (user_id),
  INDEX idx_inventory_expiry (expiry_date)
) ENGINE=InnoDB;

-- 5. RECIPES
CREATE TABLE recipes (
  recipe_id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  image_url VARCHAR(255) NULL,
  prep_time INT NOT NULL DEFAULT 10 COMMENT 'Preparation time in minutes',
  cook_time INT NOT NULL DEFAULT 15 COMMENT 'Cooking time in minutes',
  servings INT NOT NULL DEFAULT 2,
  instructions TEXT NOT NULL COMMENT 'Step-by-step instructions (one step per line)',
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_recipes_category
    FOREIGN KEY (category_id) REFERENCES categories(category_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_recipes_creator
    FOREIGN KEY (created_by) REFERENCES users(user_id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  INDEX idx_recipes_category (category_id),
  INDEX idx_recipes_name (name)
) ENGINE=InnoDB;

-- 6. RECIPE_INGREDIENTS (Many-to-many junction table)
CREATE TABLE recipe_ingredients (
  id INT AUTO_INCREMENT PRIMARY KEY,
  recipe_id INT NOT NULL,
  ingredient_id INT NOT NULL,
  quantity VARCHAR(50) NULL,
  unit VARCHAR(30) NULL,
  UNIQUE KEY uq_recipe_ingredient (recipe_id, ingredient_id),
  CONSTRAINT fk_ri_recipe
    FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_ri_ingredient
    FOREIGN KEY (ingredient_id) REFERENCES ingredients(ingredient_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_ri_recipe (recipe_id),
  INDEX idx_ri_ingredient (ingredient_id)
) ENGINE=InnoDB;

-- 7. FAVOURITES (Saved recipes per user)
CREATE TABLE favourites (
  favourite_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  recipe_id INT NOT NULL,
  saved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_recipe_fav (user_id, recipe_id),
  CONSTRAINT fk_fav_user
    FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_fav_recipe
    FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  INDEX idx_fav_user (user_id)
) ENGINE=InnoDB;
