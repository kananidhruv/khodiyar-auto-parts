# Khodiyar Auto Parts

A simple, lightweight and fully functional e-commerce website for selling two-wheeler spare parts and accessories in India.

**Important:** All products, prices, stock quantities, images, contact details and policies in this project are **editable sample placeholders**. They do **not** represent actual store inventory or a live business. Replace them with your real catalog and business information before launching.

---

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React.js + Vite, plain CSS, React Router, Axios |
| Backend | Node.js + Express.js |
| Database | MongoDB + Mongoose |
| Authentication | JWT + bcrypt (`bcryptjs`) |
| Payments | Razorpay (UPI, Cards, Net Banking) + Cash on Delivery |
| Image Uploads | Multer (local `backend/uploads` folder) |

---

## Project Structure

```
D:\new khodiyar
├── backend/
│   ├── config/          # MongoDB connection
│   ├── controllers/     # Business logic (auth, products, orders, payments, admin)
│   ├── middleware/      # JWT protect, adminOnly, error handler
│   ├── models/          # User, Product, Category, Order, Payment schemas
│   ├── routes/          # Express routes
│   ├── seed/seed.js     # Sample data seed script (8 categories, 20 products)
│   ├── tests/           # Payment verification integration test
│   ├── uploads/         # Admin-uploaded product images
│   ├── utils/           # JWT generation, server-side pricing
│   ├── .env.example     # Environment variable template
│   └── server.js        # Express server entry point
├── frontend/
│   ├── src/
│   │   ├── components/  # Navbar, Footer, ProductCard, WhatsApp button
│   │   ├── context/     # AuthContext, CartContext
│   │   ├── pages/       # All website & admin pages
│   │   ├── services/    # Axios instance
│   │   ├── styles/      # Plain CSS
│   │   └── utils/       # Client-side display helpers
│   ├── .env.example
│   └── index.html
└── README.md
```

---

## Step-by-Step Setup on Windows

### Prerequisites

1. **Node.js 18+** — download from https://nodejs.org (LTS). Verify:
   ```powershell
   node -v
   npm -v
   ```
2. **MongoDB Community Server** — download from https://www.mongodb.com/try/download/community and install with the default Windows service option. Confirm the service is running:
   ```powershell
   Get-Service MongoDB
   ```
   *(If MongoDB is installed elsewhere, update `MONGO_URI` in `backend/.env`.)*

### 1. Backend Setup

Open PowerShell in the project root (`D:\new khodiyar`):

```powershell
cd backend
npm install
copy .env.example .env
```

Edit `backend/.env` if needed (default `MONGO_URI=mongodb://127.0.0.1:27017/khodiyar_auto_parts`).

> **JWT_SECRET:** Replace with a long random string before real use.

Seed the sample data:

```powershell
npm run seed
```

This creates:
- **8 categories**
- **20 sample products** with SKU, HSN code, price, stock, compatible models and placeholder images
- **Admin account:** `admin@khodiyar.com` / `admin123`
- **Customer account:** `customer@khodiyar.com` / `customer123`

Start the backend:

```powershell
npm start
```

Backend runs at **http://localhost:5000**. Check with `http://localhost:5000/api/health`.

*(Optional: `npm run dev` uses Node's watch mode.)*

### 2. Frontend Setup

Open a second PowerShell window in the project root:

```powershell
cd frontend
npm install
copy .env.example .env
npm run dev
```

Frontend runs at **http://localhost:5173**. Open it in your browser.

To create a production frontend build:
```powershell
npm run build
```

### 3. Razorpay Setup (Test Mode First)

1. Create a free Razorpay account and log in to the **Test Mode** dashboard at https://dashboard.razorpay.com.
2. Generate Test API Keys (Key ID and Key Secret).
3. Put them in `backend/.env`:
   ```env
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
   RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxx
   RAZORPAY_WEBHOOK_SECRET=your_webhook_secret_from_dashboard
   ```
   The frontend reads the public Key ID from `/api/config/public` — **never put the secret in frontend code**.
4. In the Razorpay dashboard, add a Webhook pointing to:
   ```
   http://localhost:5000/api/orders/webhook/razorpay
   ```
   For local testing you can use a tool like ngrok to expose localhost, and select events `payment.captured` and `payment.failed`. Set the same webhook secret in `backend/.env`.
5. Restart the backend after changing `.env`.
6. Test UPI/cards/net banking using Razorpay's test details. Cash on Delivery works even without Razorpay keys (`COD_ENABLED=true`).

**Going Live:** After merchant verification, replace test keys with Live Mode keys in `backend/.env`, set `RAZORPAY_KEY_ID` accordingly, and set `NODE_ENV=production`. The same code supports Live Mode without changes.

---

## Store Contact Details (Editable)

These values live in `frontend/.env` and `backend/.env` (and are read through `frontend/src/utils/store.js`):

- **Store Name:** Khodiyar Auto Parts
- **Phone / Direct Call:** +91 99988 61736 (`tel:+919998861736`)
- **WhatsApp:** 919998861736 (`https://wa.me/919998861736`)
- **Address:** Masum Vidhyalay Building, Pedak Road, Opposite RTO, Shakti Society, Arya Nagar, Rajkot, Gujarat - 360003

The website includes **Call Now**, **WhatsApp Inquiry**, and **Google Maps Directions** buttons on the Home page, Contact page, footer, and floating quick-contact buttons on every page.

---

## Demo Login Credentials (after `npm run seed`)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@khodiyar.com` | `admin123` |
| Customer | `customer@khodiyar.com` | `customer123` |

Change these passwords before going live. Admins are created by changing a user's `role` to `admin` in MongoDB (or by editing the seed script).

---

## Features

### Customer
- Home page with promotional banner, categories, featured/latest products, Shop Now and WhatsApp button
- Product listing with search, category filter, vehicle model filter, price range, price sort and stock display
- Product details with SKU, HSN code, compatible models, Add to Cart and Buy Now
- Cart with quantity controls, remove, subtotal, shipping, GST and total
- Checkout with delivery details, Razorpay (UPI / Debit Card / Credit Card / Net Banking) and Cash on Delivery
- Server-side total calculation, signature verification, webhook validation, duplicate-payment protection
- Order history, purchased products, payment status, order status, manual courier tracking, cancellation before shipping, downloadable invoice
- Registration, login, logout, profile and saved delivery addresses
- About, Contact, Privacy Policy, Shipping Policy, Return & Refund Policy, Terms and Conditions

### Admin (`/admin`)
- Dashboard totals: products, customers, orders and paid sales
- Add, edit, delete products; update price and inventory; upload product images
- Manage categories
- View all orders; update order status and add courier company / tracking number manually
- View payment details, transaction IDs and customer list

### Order Statuses
`Pending Payment` → `Confirmed` → `Packed` → `Shipped` → `Delivered` (or `Cancelled`)

---

## Pricing Rules (Editable)

Defined in `backend/.env` and enforced on the server (`backend/utils/pricing.js`):
- `SHIPPING_FLAT_RATE=60` — flat ₹60 shipping below ₹999
- `FREE_SHIPPING_ABOVE=999` — free shipping on orders ₹999+
- `GST_RATE=0.18` — 18% GST on item subtotal

---

## API Overview

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | `/api/health`, `/api/config/public` | Public |
| GET | `/api/categories`, `/api/products`, `/api/products/:id`, `/api/products/meta/filters` | Public |
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET/PUT | `/api/auth/profile` | Customer |
| POST/PUT/DELETE | `/api/auth/address` | Customer |
| POST | `/api/orders` | Customer |
| POST | `/api/orders/verify-payment`, `/api/orders/payment-failed` | Customer |
| POST | `/api/orders/webhook/razorpay` | Razorpay (raw body + HMAC) |
| GET | `/api/orders/my`, `/api/orders/:id` | Customer (owner) |
| PUT | `/api/orders/:id/cancel` | Customer (owner) |
| GET | `/api/admin/stats`, `/api/admin/orders`, `/api/admin/payments`, `/api/admin/users` | Admin |
| PUT | `/api/admin/orders/:id/status` | Admin |
| POST/PUT/DELETE | `/api/categories`, `/api/products` | Admin |
| POST | `/api/upload` | Admin |

---

## Testing

With both servers running:

```powershell
cd backend
npm run test:payment
```

This integration test checks invalid signature rejection, valid signature confirmation, server-side stock decrement and duplicate-verification idempotency.

Security checks verified:
- JWT protection on all customer/admin routes
- Role-based admin authorization (403 for customers)
- Customer order isolation (403 for other users' orders)
- Server-side price, shipping and tax calculation
- Stock validation and atomic decrement before order confirmation
- Razorpay webhook HMAC signature verification
- No secret keys exposed in frontend code

---

## Troubleshooting

- **MongoDB connection error:** Start the MongoDB Windows service (`Start-Service MongoDB`) or check `MONGO_URI`.
- **Empty product list:** Run `npm run seed` inside `backend`.
- **"Online payment is not configured":** Set real Razorpay Test Key ID and Secret in `backend/.env`, then restart the backend.
- **Admin page says "Admin access required":** Log in with the admin account (`admin@khodiyar.com` / `admin123`).
- **Port already in use:** Change `PORT` in `backend/.env` (and `VITE_API_URL` in `frontend/.env`).
- **Images not loading:** The seed uses `placehold.co` placeholder URLs; replace with real image URLs or upload via the admin panel.
