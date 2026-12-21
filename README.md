# Northstar Store — Full-stack E-commerce Semester Project

A beginner-friendly e-commerce project built with React, Express, Node.js and MySQL. It includes a customer store and a separate admin workspace.

## Requirements

- Node.js 18 or newer
- MySQL 8 (or compatible MySQL server)
- npm
- A browser

## 1. Create the database

1. Start MySQL (for example, using MySQL Workbench or XAMPP).
2. Open `database/database.sql` in MySQL Workbench.
3. Run the complete SQL script. It creates the `ecommerce_store` database and tables.

Tables: `users`, `categories`, `products`, `cart`, `orders`, `order_items`.

## 2. Configure and run the backend

Open a terminal in the `backend` folder:

```bash
npm install
```

Copy `.env.example` to a new file named `.env`. Update `DB_USER` and `DB_PASSWORD` to match your local MySQL account. Set a long random `JWT_SECRET`.

Example local settings:

```env
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=ecommerce_store
JWT_SECRET=change-this-to-a-long-random-secret
```

Create the first admin account:

```bash
npm run seed:admin
```

Start the API:

```bash
npm run dev
```

The backend runs at `http://localhost:5000`. Check `http://localhost:5000/api/health` to confirm the database connection.

**Demo admin login:** `admin@store.com` / `Admin123!`

Change this password before using the project outside a local classroom demo. The seed script creates this account only if it does not already exist.

## 3. Run the React frontend

Open a second terminal in the `frontend` folder:

```bash
npm install
npm run dev
```

Open the local URL shown by Vite, usually `http://localhost:5173`.

Optional frontend environment file: create `frontend/.env` if the backend is hosted somewhere other than localhost:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SERVER_URL=http://localhost:5000
```

Restart Vite after changing environment variables.

## 4. Test the main workflows

1. Open the website and visit Shop. Initially, the database has categories but no products.
2. Go to `/admin-login` and sign in with the demo admin account.
3. Open Products and add a product. Add a name, price, stock, category, description and image.
4. Return to Shop. The new product is fetched from MySQL through the API.
5. Register a customer account.
6. Open a product and add it to the cart.
7. Visit Cart, change quantity or remove an item.
8. Checkout using delivery name, phone, address and city. This demo uses Cash on Delivery.
9. Visit My orders to see the new order and its status.
10. Log out, sign in as admin, open Orders and update the status.
11. Return to the customer account to see the updated status.

## 5. Main API endpoints

| Method | Endpoint | Purpose | Access |
|---|---|---|---|
| POST | `/api/auth/register` | Create customer account | Public |
| POST | `/api/auth/login` | Login | Public |
| GET | `/api/auth/me` | Current account | Logged-in |
| GET | `/api/products` | List/search/filter products | Public |
| GET | `/api/products/:id` | Product details | Public |
| POST/PUT/DELETE | `/api/products` | Manage products | Admin |
| GET | `/api/categories` | List categories | Public |
| POST/PUT/DELETE | `/api/categories` | Manage categories | Admin |
| GET/POST/PUT/DELETE | `/api/cart` | Manage customer's cart | Customer |
| POST | `/api/orders` | Place an order | Customer |
| GET | `/api/orders/mine` | Customer order history | Customer |
| GET | `/api/orders` | All orders | Admin |
| PUT | `/api/orders/:id/status` | Update order status | Admin |
| GET | `/api/admin/dashboard` | Dashboard totals | Admin |
| GET | `/api/admin/customers` | Customer list | Admin |
| POST | `/api/upload` | Upload product image | Admin |

For product update/delete, use `/api/products/:id`. For category update/delete, use `/api/categories/:id`.

## 6. Important implementation notes

- Passwords are hashed using `bcryptjs`; plain-text passwords are never stored.
- Login returns a JWT token. The frontend sends it in the `Authorization: Bearer <token>` header.
- The backend checks the token and admin role before admin-only actions.
- Customer registration always creates a `customer` role. A customer cannot choose the `admin` role through the public registration endpoint.
- The cart is stored in MySQL, not only in browser memory.
- Order placement uses a database transaction. It checks stock, creates the order and order items, reduces stock and clears the cart together.
- Product deletion is a soft delete (`is_active = 0`) so previous order records remain meaningful.
- Product images are saved in `backend/uploads` and served by Express.
- Checkout is a classroom demo using Cash on Delivery. No real payment gateway is connected.
- This is a learning project, not a production-ready commerce platform. Before public deployment add HTTPS, stricter rate limiting, CSRF strategy appropriate to the auth design, stronger upload validation/storage, logging, backups, privacy policy and operational monitoring.

## 7. Troubleshooting

- **Database connection error:** Check that MySQL is running, database name is correct and `.env` credentials match MySQL.
- **Cannot log in:** Run `npm run seed:admin` in backend. Confirm the API is running.
- **Frontend cannot reach API:** Check backend terminal and `VITE_API_URL`. Restart Vite after editing `.env`.
- **Image not visible:** Confirm backend is running and the image file exists in `backend/uploads`.
- **Admin page redirects to admin login:** Sign in using the admin account, not a customer account.
- **Category deletion fails:** A product still references that category. Edit the product first and move it to another category.

## 8. Viva preparation (simple answers)

**What is React?** React is a JavaScript library used to build user interfaces from reusable components.

**Why did we use React?** It helps us divide the website into components such as Navbar, Product Card, Cart and Admin Panel.

**What is HTML?** HTML defines the structure and content of a web page.

**What is CSS?** CSS controls the appearance, layout, colours and responsive design.

**What is JavaScript?** JavaScript adds logic and interaction to the website.

**What is Node.js?** Node.js lets JavaScript run outside the browser, for example on our backend server.

**What is Express?** Express is a Node.js framework that makes it easier to create routes and REST APIs.

**What is MySQL?** MySQL is a relational database. It stores data in tables connected through keys.

**How does frontend communicate with backend?** React sends HTTP requests to Express API endpoints. Express processes the request and reads or writes MySQL data.

**What is an API?** An API is an interface that lets two software parts communicate. Our React frontend uses backend API endpoints.

**What is CRUD?** CRUD means Create, Read, Update and Delete. Admin product management uses these operations.

**How does customer authentication work?** The backend checks the email and compares the password with its bcrypt hash. If correct, it returns a signed JWT token.

**How does admin authentication work?** Admin uses the same login endpoint, but protected backend routes check that the token role is `admin`.

**How are products stored?** Product details are saved in the `products` table. The frontend requests them using `GET /api/products`.

**How does the cart work?** Each customer has cart rows in the `cart` table. The rows connect a user and a product and store quantity.

**How does order placement work?** The backend checks cart and stock, creates an order and its order items, reduces stock and clears the cart in one database transaction.

**How does admin add or delete products?** The admin form sends POST or DELETE requests. The backend validates the admin token and updates MySQL. The customer shop fetches the updated database records.

**How are images uploaded?** React sends the selected file as multipart form data. Multer saves it in `backend/uploads`, and the database stores its URL.

**What are primary and foreign keys?** A primary key uniquely identifies a row. A foreign key connects a row to another table, for example a product to its category.

**Why do we use password hashing?** Hashing avoids storing the original password in the database.

**What is a JWT?** JSON Web Token is a signed token that the frontend sends to prove the user has logged in.

**Why use a database transaction for orders?** It ensures the order, order items, stock changes and cart clearing succeed together or roll back together.

**What is the difference between customer and admin?** A customer shops and sees their own orders. An admin manages products, categories, customers and all orders.

**What happens when admin changes a product?** The backend updates the MySQL row. When the store requests products again, it receives the latest data.

## 9. Project flow to explain in viva

Customer browser (React) → HTTP request (Axios) → Express route → authentication/validation → MySQL query → JSON response → React updates the page.

Admin uses the same flow, but admin routes also check the role stored in the signed JWT.
