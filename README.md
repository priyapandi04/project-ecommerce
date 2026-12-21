# Morrow Storefront

A responsive React + Express e-commerce portfolio project backed by MongoDB Atlas. The React homepage retains its original styling and now loads products and categories from the API.

## Run locally

1. Install Node.js 20.19 or newer.
2. From this folder, install the frontend dependencies:

   ```sh
   npm install
   ```

3. Install backend dependencies:

   ```sh
   cd server
   npm install
   cd ..
   ```

4. Optionally copy `.env.example` to `.env` to set the frontend API URL. The default is `http://localhost:5000/api/v1`.

   ```powershell
   Copy-Item .\.env.example .\.env
   ```
5. Start the frontend development server:

   ```sh
   npm run dev
   ```

6. Create a production build:

   ```sh
   npm run build
   ```

## Backend and MongoDB

The Express API is in `server/` and uses MongoDB through Mongoose. From the project root, copy `server/.env.example` to `server/.env`, then set `MONGODB_URI` to a MongoDB Atlas connection string and configure the Atlas network access list. Set `JWT_SECRET` to a random secret of at least 32 characters. Keep the real `.env` file private; it is ignored by Git.

```powershell
Copy-Item .\server\.env.example .\server\.env
```

Start the API in a second terminal:

```sh
npm run dev:api
```

Seed the sample homepage categories and products into the connected database:

```sh
npm run seed:api
```

To provision an administrator, set `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` of at least 16 characters in the private `server/.env`, then run `npm run create:admin`. Public registration always creates a customer account.

The API includes:

- Catalog: `GET /api/v1/products`, `GET /api/v1/products/:slugOrId`, and `GET /api/v1/categories`. Product listing accepts `search`, `category`, `minPrice`, `maxPrice`, `sort`, `page`, and `limit`.
- Authentication: `POST /api/v1/auth/register`, `/login`, `/logout`, and `GET /api/v1/auth/me`. JWTs are set in HTTP-only cookies.
- Cart: `GET /api/v1/cart`, `POST /api/v1/cart/items`, `PATCH /api/v1/cart/items/:productId`, and `DELETE /api/v1/cart/items/:productId`.
- Orders: `POST /api/v1/orders` performs a mock payment and inventory-checked checkout; `GET /api/v1/orders` lists the signed-in customer’s orders. Order details and tracking are under `/api/v1/orders/:orderNumber`.
- Admin: `/api/v1/admin/overview`, `/products`, `/categories`, and `/orders` are role-protected. Catalog removals archive records to preserve order history.

Liveness and readiness checks are at `/health/live` and `/api/v1/health`. Run API unit tests with `npm run test:api`. Run the Atlas-backed authentication, cart, checkout, and admin workflow test with PowerShell:

```powershell
$env:RUN_DB_INTEGRATION_TESTS = "true"
npm run test:api:db
Remove-Item Env:\RUN_DB_INTEGRATION_TESTS
```

The database workflow test creates and removes temporary records and requires a seeded Atlas database.

## Current storefront interactions

- Search, filter, and sort products loaded from MongoDB.
- Register, sign in, and sign out using secure HTTP-only JWT cookies.
- View product details, manage a database-backed cart, and complete mock-payment checkout.
- View order history and tracking updates.
- Manage catalog, categories, inventory, and order status in the admin dashboard.

Product images are loaded from Unsplash and the page uses Google Fonts; those assets require an internet connection.

## Deployment preparation

- **Render API:** `render.yaml` defines the backend service using `server/` as its root. Set `MONGODB_URI`, a random `JWT_SECRET` (at least 32 characters), and `CORS_ORIGINS` to the exact deployed Vercel origin in Render’s environment settings.
- **Vercel frontend:** deploy the project root; the Vite build outputs `dist/`, and `vercel.json` sends client-side routes to the React app. Set `VITE_API_URL` to `https://<your-render-service>.onrender.com/api/v1`.
- **MongoDB Atlas:** keep the URI in Render’s secret environment settings. Configure Atlas Network Access for the Render service’s outbound IPs; do not expose the database to all IPs unless you have explicitly accepted that risk.
- **Administrator:** provision the production admin from a trusted environment by temporarily supplying `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` to `npm run create:admin`; remove the password from the environment after it succeeds.

The repository is deployment-ready but is not publicly deployed until it is pushed to GitHub and connected to the Vercel and Render accounts.
