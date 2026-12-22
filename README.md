# FridgeChef — Smart Recipe Recommendation System

**FridgeChef** is a full-stack web application that helps users reduce food waste by tracking ingredients in their refrigerator and recommending recipes based on a **pure rule-based ingredient-matching algorithm** (no AI, no machine learning, no external AI APIs).

---

## Key Features

- **User Authentication:** Register, login, logout, password hashing (`bcryptjs`), JWT session management, and form validation.
- **Dashboard:** Shows total ingredients in fridge, total available recipes, expiring/expired item count, saved favourites, recently added ingredients, expiry alerts, and top recommended recipes.
- **Fridge Inventory (CRUD):** Add, view, search, filter, edit, and delete ingredients with category, quantity, unit, and expiry date — plus automatic expiry warnings (`Expired`, `Expires today`, `Expires in 1–3 days`, `Fresh`).
- **Rule-Based Recipe Recommendation:** Compares user's fridge contents against recipe requirements and sorts recipes from highest to lowest matching percentage.
- **Recipe Details:** Displays recipe photo, description, prep & cook time, servings, matched vs. missing ingredients, and numbered step-by-step instructions.
- **Favourite Recipes:** Save and remove favourite dishes with live fridge match scores.
- **Admin Panel:** Dedicated admin login, stats overview, view registered users, full CRUD for recipes (with dynamic ingredient rows), and full CRUD for recipe categories.

---

## Matching Algorithm (No AI)

```text
Matching Percentage = (Number of available required ingredients / Total required ingredients) × 100
```

**Example — Vegetable Omelette**
- Required ingredients (5): `Egg`, `Onion`, `Tomato`, `Salt`, `Black Pepper`
- User's fridge (4): `Egg`, `Onion`, `Tomato`, `Salt`
- Result: `(4 / 5) × 100 = 80% Match` (Missing: `Black Pepper`)

Implementation file: [matcher.js](backend/utils/matcher.js)

---

## Technology Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| Backend | Node.js, Express.js |
| Database | MySQL 8.0 (`mysql2`) |
| Security | `bcryptjs` password hashing, `jsonwebtoken` (JWT) |

---

## Project Folder Structure

```text
fridgechef/
├── assets/
│   ├── css/
│   │   └── style.css          # Sage green, cream & white responsive theme
│   ├── js/
│   │   ├── api.js             # Shared API helper, auth guard, navbar, cards, toasts
│   │   ├── auth.js            # Login & register logic
│   │   ├── dashboard.js       # Dashboard stats & recommendations
│   │   ├── inventory.js       # Fridge CRUD & expiry warnings
│   │   ├── recipes.js         # Recipe search, filter & match sorting
│   │   ├── recipe-details.js  # Full recipe view & ingredients checklist
│   │   ├── favourites.js      # Saved favourite recipes
│   │   └── admin.js           # Admin panel CRUD for recipes & categories
│   └── images/                # Local editorial food photography
├── backend/
│   ├── config/
│   │   └── db.js              # MySQL connection pool
│   ├── middleware/
│   │   └── auth.js            # JWT & admin authorization middleware
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── dashboardRoutes.js
│   │   ├── inventoryRoutes.js
│   │   ├── recipeRoutes.js
│   │   ├── favouriteRoutes.js
│   │   ├── categoryRoutes.js
│   │   └── adminRoutes.js
│   ├── utils/
│   │   └── matcher.js         # Rule-based matching & expiry logic
│   ├── .env.example
│   ├── .env
│   ├── init-db.js             # Optional script to create & seed DB
│   ├── package.json
│   └── server.js              # Express server (serves API + frontend)
├── database/
│   ├── schema.sql             # Creates `fridgechef` DB & all 7 tables
│   └── seed.sql               # Sample users, categories, ingredients & recipes
├── frontend/
│   ├── index.html             # Landing page
│   ├── login.html
│   ├── register.html
│   ├── dashboard.html
│   ├── inventory.html
│   ├── recipes.html
│   ├── recipe-details.html
│   ├── favourites.html
│   └── admin.html
└── README.md
```

---

## Database Schema (`fridgechef`)

All 7 tables with primary keys, foreign keys, and constraints are defined in [schema.sql](database/schema.sql):

1. `users` — Registered user & admin accounts (`password_hash`, `role`)
2. `categories` — Recipe categories (Breakfast, Lunch, Dinner, Salad, etc.)
3. `ingredients` — Master catalog of ingredients
4. `fridge_inventory` — Each user's personal fridge items (`FK -> users`, `FK -> ingredients`)
5. `recipes` — Recipe details (`FK -> categories`, `FK -> users`)
6. `recipe_ingredients` — Junction table linking recipes and required ingredients (M:N)
7. `favourites` — User saved recipes (`FK -> users`, `FK -> recipes`)

---

## How to Run the Project in VS Code

### Prerequisites
- **Node.js** (v18+ recommended) — check with `node -v`
- **MySQL Server 8.0** (and optionally **MySQL Workbench**)
- **VS Code**

### Step 1: Open the Project in VS Code
1. Open VS Code.
2. Click **File → Open Folder…** and select the `fridgechef` folder.
3. Open the integrated terminal (**Terminal → New Terminal**).

### Step 2: Configure Environment Variables
1. Open `backend/.env`.
2. Set your MySQL password and username:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_mysql_root_password
   DB_NAME=fridgechef
   JWT_SECRET=fridgechef_dev_jwt_secret_key_2026_change_in_prod
   JWT_EXPIRES_IN=7d
   ```

### Step 3: Install Backend Dependencies
In the VS Code terminal:
```bash
cd backend
npm install
```

### Step 4: Create & Seed the MySQL Database
Make sure your **MySQL Server 8.0** service is running, then choose **either** method:

**Option A — Automatic Script (Easiest):**
```bash
# Inside the backend/ folder
npm run init-db
```

**Option B — MySQL Workbench:**
1. Open **MySQL Workbench** and connect to your local server.
2. Open `database/schema.sql` and click the **Execute (⚡)** icon.
3. Open `database/seed.sql` and click **Execute (⚡)**.

**Option C — MySQL CLI:**
```bash
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < database/schema.sql
"C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p < database/seed.sql
```

### Step 5: Start the Server
Inside the `backend/` folder:
```bash
npm start
```
(Or use `npm run dev` for automatic reload with `nodemon`.)

You should see:
```text
  FridgeChef server is running!
  URL: http://localhost:5000
[DB] Connected to MySQL database "fridgechef"
```

### Step 6: Open in Browser
Visit **`http://localhost:5000`** in Chrome/Edge/Firefox!

---

## Sample Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Demo User** | `user@fridgechef.com` | `User@123` |
| **Admin** | `admin@fridgechef.com` | `Admin@123` |

> The demo user already comes with sample fridge ingredients (including `Egg`, `Onion`, `Tomato`, `Salt` — giving an **80% Match** on *Vegetable Omelette*, plus items nearing expiry so expiry warnings appear immediately!).

---

## REST API Overview

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public | Login & receive JWT token |
| `GET` | `/api/auth/me` | Auth | Get logged-in user profile |
| `POST` | `/api/auth/logout` | Public | Logout confirmation |
| `GET` | `/api/dashboard` | Auth | Summary stats, recent items & top matches |
| `GET` | `/api/inventory` | Auth | List fridge items (search & filter) |
| `GET` | `/api/inventory/ingredients-list` | Public | Master ingredients for autocomplete |
| `POST` | `/api/inventory` | Auth | Add ingredient to fridge |
| `PUT` | `/api/inventory/:id` | Auth | Edit fridge ingredient |
| `DELETE` | `/api/inventory/:id` | Auth | Delete fridge ingredient |
| `GET` | `/api/recipes` | Public / Auth | All recipes sorted by match % |
| `GET` | `/api/recipes/:id` | Public / Auth | Full recipe details & match breakdown |
| `GET` | `/api/favourites` | Auth | User's saved favourite recipes |
| `POST` | `/api/favourites/:recipeId` | Auth | Add recipe to favourites |
| `DELETE` | `/api/favourites/:recipeId` | Auth | Remove recipe from favourites |
| `GET` | `/api/categories` | Public | List recipe categories with counts |
| `GET` | `/api/admin/stats` | Admin | System totals |
| `GET` | `/api/admin/users` | Admin | List registered users |
| `GET` | `/api/admin/recipes` | Admin | List all recipes for management |
| `POST` | `/api/admin/recipes` | Admin | Add a new recipe with ingredients |
| `PUT` | `/api/admin/recipes/:id` | Admin | Edit an existing recipe |
| `DELETE` | `/api/admin/recipes/:id` | Admin | Delete a recipe |
| `POST` | `/api/admin/categories` | Admin | Create a category |
| `PUT` | `/api/admin/categories/:id` | Admin | Edit a category |
| `DELETE` | `/api/admin/categories/:id` | Admin | Delete a category |
