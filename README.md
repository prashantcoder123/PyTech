# SubTrack — Subscription & Payment Management System

A full-stack **MERN (MongoDB Atlas, Express.js, React.js, Node.js)** multi-user subscription and manual payment approval platform built with role-based JWT authentication, MongoDB ACID transactions, Nodemailer email notifications, automated `node-cron` expiry reminders (7, 3, and 1 day before expiration), and Swagger OpenAPI documentation.

---

## Live Deployment & Links

- **Live Demo (Frontend - Netlify)**: https://multisystemsubscription.netlify.app
- **Backend API (Render)**: https://pytech-i2lz.onrender.com
- **Swagger API Documentation**: https://pytech-i2lz.onrender.com/api-docs
- **GitHub Repository**: https://github.com/prashantcoder123/PyTech

---

## Test Credentials (after running `npm run seed`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@subtrack.com` | `Admin@123` |
| **Client** | `client@subtrack.com` | `Client@123` |

---



## Features

### Client Features
- **Register & Login**: Secure JWT authentication with `bcryptjs` password hashing.
- **Browse Plans**: View active subscription tiers (Basic, Pro, Premium, and admin-created plans).
- **Manual Payment Submission**: Submit payment method (`UPI`, `Bank Transfer`, `Card`, `Other`), unique Transaction/UTR ID, and optional notes. Server enforces plan pricing to prevent client-side tampering.
- **Client Dashboard**: Track active subscription validity, remaining days progress bar, payment verification history, rejection reasons, and expiry warning banners.
- **Email Notifications**: Automatic emails on subscription activation, payment rejection, and 7/3/1-day expiry reminders.

### Admin Features
- **Admin Control Center**: View all registered users, payment submissions, subscriptions, and plans.
- **Atomic Payment Approval**: Approving a pending payment runs inside a **MongoDB Atlas transaction**, atomically transitions the payment from `pending` to `approved`, calculates `startDate` & `expiryDate`, creates an active subscription (enforced unique per `paymentId`), and sends an activation email.
- **Payment Rejection**: Reject pending payments with a required reason and notify the client.
- **Plan Management**: Create, edit, toggle active status, and delete subscription plans.
- **Subscription Monitoring**: Cancel active subscriptions, inspect sent reminders, and manually trigger the expiry & reminder job.

---

## Tech Stack

- **Frontend**: React 19, Vite, Tailwind CSS v4, React Router v7, Axios, Lucide Icons
- **Backend**: Node.js, Express 5, Mongoose 9 (MongoDB Atlas), JWT, bcryptjs, express-validator
- **Notifications & Scheduling**: Nodemailer, node-cron (plus external webhook `/api/jobs/expiry-check`)
- **API Documentation**: Swagger (`swagger-jsdoc` + `swagger-ui-express` at `/api-docs`)

---

## Project Structure

```text
pytech/
├── Backend/
│   ├── config/         # MongoDB Atlas connection & Swagger config
│   ├── controllers/    # Auth, Plans, Payments, Subscriptions, Admin logic
│   ├── jobs/           # node-cron expiry & 7/3/1-day reminder worker
│   ├── middleware/     # JWT protect, role authorize, error & validation handlers
│   ├── models/         # User, Plan, Payment, Subscription schemas
│   ├── routes/         # Express route definitions + Swagger annotations
│   ├── scripts/        # Database seed script (admin, client, default plans)
│   ├── services/       # Nodemailer email service
│   ├── utils/          # JWT generator & IST date utilities
│   ├── .env.example
│   └── server.js
├── Frontend/
│   ├── src/
│   │   ├── components/ # Navbar, StatCard, StatusBadge, PlanModal, RejectModal
│   │   ├── context/    # AuthContext
│   │   ├── pages/      # Login, Register, Plans, Payment, ClientDashboard, AdminDashboard
│   │   ├── routes/     # ProtectedRoute
│   │   └── services/   # Axios API client
│   ├── .env.example
│   └── vite.config.js
└── README.md
```

---

## MongoDB Atlas Setup (Required — No Local MongoDB)

1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/cloud/atlas).
2. Create a database user and allow network access (e.g., `0.0.0.0/0` for Render/development or your current IP).
3. Copy your SRV connection string (`mongodb+srv://<username>:<password>@<cluster>.mongodb.net/subtrack?retryWrites=true&w=majority`).
4. Paste it into `Backend/.env` as `MONGODB_URI`.

---

## Local Setup & Running

### 1. Backend Setup
```bash
cd Backend
npm install
# Configure Backend/.env using Backend/.env.example
npm run seed   # Seeds Admin, Demo Client, and Basic/Pro/Premium plans
npm run dev    # Starts API on http://localhost:5000
```

Swagger API Documentation: `http://localhost:5000/api-docs`

### 2. Frontend Setup
```bash
cd Frontend
npm install
# Configure Frontend/.env using Frontend/.env.example
npm run dev    # Starts Vite app on http://localhost:5173
```

---

## REST API Endpoints

- Full request/response examples: [`API_DOCS.md`](./API_DOCS.md)
- OpenAPI 3.0 JSON spec: [`docs/openapi.json`](./docs/openapi.json)
- Postman Collection: [`docs/SubTrack.postman_collection.json`](./docs/SubTrack.postman_collection.json)
- Live Swagger UI (Production): https://pytech-i2lz.onrender.com/api-docs
- Live Swagger UI (Local): `http://localhost:5000/api-docs`

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a client user |
| `POST` | `/api/auth/login` | Public | Authenticate and get JWT |
| `GET` | `/api/auth/me` | Private | Get current user profile |
| `GET` | `/api/plans` | Public | List active plans |
| `POST` | `/api/payments` | Client | Submit manual payment reference |
| `GET` | `/api/payments/me` | Client | Get own payment history |
| `GET` | `/api/subscriptions/me` | Client | Get own subscriptions |
| `GET` | `/api/admin/users` | Admin | List all users |
| `GET` | `/api/admin/payments` | Admin | List all payments |
| `PATCH` | `/api/admin/payments/:id/approve` | Admin | Approve payment & activate subscription (transactional) |
| `PATCH` | `/api/admin/payments/:id/reject` | Admin | Reject payment with reason |
| `POST` | `/api/admin/plans` | Admin | Create subscription plan |
| `PUT` | `/api/admin/plans/:id` | Admin | Update subscription plan |
| `DELETE` | `/api/admin/plans/:id` | Admin | Delete subscription plan |
| `GET` | `/api/admin/subscriptions` | Admin | List all subscriptions |
| `PATCH` | `/api/admin/subscriptions/:id/cancel` | Admin | Cancel an active subscription |
| `POST` | `/api/admin/jobs/run-expiry` | Admin | Manually trigger expiry & reminder job |
| `POST` | `/api/jobs/expiry-check` | Cron Secret | External scheduler webhook (`x-cron-secret`) |

---

## Deployment Guide

### Backend on Render
1. Push repository to GitHub.
2. Create a **Web Service** on Render pointing to the `Backend` root directory.
3. Build command: `npm install` | Start command: `npm start`.
4. Add environment variables from `Backend/.env.example` (set `CLIENT_URL` to `https://multisystemsubscription.netlify.app`).
5. **External Cron (Recommended if using Render free tier)**: Set `ENABLE_IN_PROCESS_CRON=false` and schedule a daily POST request to `https://pytech-i2lz.onrender.com/api/jobs/expiry-check` with header `x-cron-secret: <CRON_SECRET>` using [cron-job.org](https://cron-job.org).

### Frontend on Netlify
1. Import `prashantcoder123/PyTech` in Netlify with **Base directory** = `Frontend`, **Build command** = `npm run build`, **Publish directory** = `Frontend/dist`.
2. Add environment variable `VITE_API_URL=https://pytech-i2lz.onrender.com/api` (also configured in `Frontend/.env.production`).
3. Ensure `Frontend/public/_redirects` contains `/* /index.html 200` for React Router SPA navigation.
