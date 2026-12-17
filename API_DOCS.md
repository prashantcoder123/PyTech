# SubTrack REST API Documentation

- **Base URL (Production - Render)**: `https://pytech-i2lz.onrender.com`
- **Base URL (Local)**: `http://localhost:5000`
- **Interactive Swagger UI (Live)**: https://pytech-i2lz.onrender.com/api-docs
- **Frontend App (Live)**: https://multisystemsubscription.netlify.app
- **OpenAPI 3.0 Spec (JSON)**: [`docs/openapi.json`](./docs/openapi.json)
- **Postman Collection**: [`docs/SubTrack.postman_collection.json`](./docs/SubTrack.postman_collection.json)

---

## Authentication

Protected endpoints require a JWT Bearer token in the `Authorization` header:

```http
Authorization: Bearer <your_jwt_token>
```

Tokens are returned on `POST /api/auth/register` and `POST /api/auth/login`.

---

## Standard Error Format

```json
{
  "success": false,
  "message": "Descriptive error message"
}
```

Validation errors (`400`) also include an `errors` array:

```json
{
  "success": false,
  "message": "Valid email is required",
  "errors": [
    { "field": "email", "message": "Valid email is required" }
  ]
}
```

---

## 1. Health & Scheduler

### `GET /api/health`
Check API service status.

- **Access**: Public
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "service": "SubTrack API",
  "timestamp": "2026-12-17T14:30:00.000Z"
}
```

### `POST /api/jobs/expiry-check`
External cron webhook to expire past-due subscriptions and send 7-, 3-, and 1-day expiry reminder emails.

- **Access**: Cron Secret (`x-cron-secret` header matching `CRON_SECRET` env var)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "expiredCount": 1,
    "remindersSent": 2,
    "remindersFailed": 0
  }
}
```

---

## 2. Authentication (`/api/auth`)

### `POST /api/auth/register`
Register a new client account. Role is always enforced as `"client"`.

- **Access**: Public
- **Request Body**:
```json
{
  "name": "Prashant Kumar",
  "email": "prashant@example.com",
  "password": "Password@123"
}
```
- **Response (`201 Created`)**:
```json
{
  "success": true,
  "message": "Registration successful.",
  "data": {
    "user": {
      "id": "6761abc123...",
      "name": "Prashant Kumar",
      "email": "prashant@example.com",
      "role": "client"
    },
    "token": "<jwt_token>"
  }
}
```
- **Errors**: `400` Validation failed | `409` Email already exists

---

### `POST /api/auth/login`
Authenticate an existing user (Client or Admin) and return a JWT token.

- **Access**: Public
- **Request Body**:
```json
{
  "email": "client@subtrack.com",
  "password": "Client@123"
}
```
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Login successful.",
  "data": {
    "user": {
      "id": "6761abc123...",
      "name": "Demo Client",
      "email": "client@subtrack.com",
      "role": "client"
    },
    "token": "<jwt_token>"
  }
}
```
- **Errors**: `400` Validation failed | `401` Invalid email or password

---

### `GET /api/auth/me`
Get the currently authenticated user's profile.

- **Access**: Private (`Bearer Token`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": "6761abc123...",
      "name": "Demo Client",
      "email": "client@subtrack.com",
      "role": "client",
      "createdAt": "2026-12-17T12:00:00.000Z"
    }
  }
}
```

---

## 3. Subscription Plans (`/api/plans`)

### `GET /api/plans`
Retrieve subscription plans sorted by price ascending.

- **Access**: Public
- **Query Params**: `all=true` (optional — includes inactive plans when `true`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "_id": "6761plan01...",
      "name": "Basic",
      "price": 299,
      "duration": 30,
      "description": "Ideal starter plan for monthly subscription access.",
      "features": ["Subscription access", "Email notifications", "30-day validity"],
      "isActive": true
    }
  ]
}
```

---

## 4. Client Payments (`/api/payments`)

### `POST /api/payments`
Submit manual payment details for a plan. The server fetches the plan's authoritative price from MongoDB.

- **Access**: Private (`Bearer Token`)
- **Request Body**:
```json
{
  "planId": "6761plan01...",
  "transactionId": "UTR20261217998877",
  "paymentMethod": "UPI",
  "notes": "Paid via GPay"
}
```
- `paymentMethod` enum: `"UPI" | "Bank Transfer" | "Card" | "Other"` (optional, defaults to `"UPI"`)
- **Response (`201 Created`)**:
```json
{
  "success": true,
  "message": "Payment submitted successfully and is awaiting admin verification.",
  "data": {
    "_id": "6761pay01...",
    "userId": "6761abc123...",
    "planId": {
      "_id": "6761plan01...",
      "name": "Basic",
      "price": 299,
      "duration": 30
    },
    "amount": 299,
    "transactionId": "UTR20261217998877",
    "paymentMethod": "UPI",
    "status": "pending",
    "createdAt": "2026-12-17T13:00:00.000Z"
  }
}
```
- **Errors**: `400` Validation error | `404` Plan not found/inactive | `409` Duplicate transaction ID

---

### `GET /api/payments/me`
Get the authenticated client's payment history.

- **Access**: Private (`Bearer Token`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "_id": "6761pay01...",
      "planId": { "_id": "6761plan01...", "name": "Basic", "price": 299, "duration": 30 },
      "amount": 299,
      "transactionId": "UTR20261217998877",
      "paymentMethod": "UPI",
      "status": "approved",
      "rejectionReason": "",
      "createdAt": "2026-12-17T13:00:00.000Z"
    }
  ]
}
```

---

## 5. Client Subscriptions (`/api/subscriptions`)

### `GET /api/subscriptions/me`
Get the authenticated client's subscriptions (automatically marks any past-due active subscription as `expired`).

- **Access**: Private (`Bearer Token`)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "_id": "6761sub01...",
      "planId": { "_id": "6761plan01...", "name": "Basic", "price": 299, "duration": 30 },
      "paymentId": { "_id": "6761pay01...", "transactionId": "UTR20261217998877", "amount": 299 },
      "startDate": "2026-12-17T13:05:00.000Z",
      "expiryDate": "2027-01-16T13:05:00.000Z",
      "status": "active",
      "remindersSent": []
    }
  ]
}
```

---

## 6. Admin Endpoints (`/api/admin`)

All endpoints below require a valid JWT **and** `role === "admin"` (`403 Forbidden` for clients).

### `GET /api/admin/users`
List all registered users (passwords excluded).

- **Response (`200 OK`)**: `{ "success": true, "count": 2, "data": [...] }`

---

### `GET /api/admin/payments`
List all payment submissions across users.

- **Query Params**: `status=pending|approved|rejected` (optional)
- **Response (`200 OK`)**: `{ "success": true, "count": 5, "data": [...] }`

---

### `PATCH /api/admin/payments/:id/approve`
Atomically approves a `pending` payment inside a **MongoDB Atlas transaction**, calculates `startDate` & `expiryDate`, activates the subscription, and sends an activation email.

- **Path Param**: `id` (Payment MongoDB ObjectId)
- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Payment approved and subscription activated.",
  "data": {
    "payment": { "_id": "6761pay01...", "status": "approved" },
    "subscription": {
      "_id": "6761sub01...",
      "status": "active",
      "startDate": "2026-12-17T13:05:00.000Z",
      "expiryDate": "2027-01-16T13:05:00.000Z"
    }
  },
  "emailStatus": { "sent": true, "messageId": "<...>" }
}
```
- **Errors**: `404` Payment not found | `409` Payment already approved/rejected

---

### `PATCH /api/admin/payments/:id/reject`
Reject a `pending` payment with a required reason and notify the client by email.

- **Request Body**:
```json
{
  "rejectionReason": "Transaction reference not found in bank statement"
}
```
- **Response (`200 OK`)**: `{ "success": true, "message": "Payment rejected.", "data": { ... }, "emailStatus": { ... } }`
- **Errors**: `400` Missing reason | `404` Not found | `409` Already processed

---

### `POST /api/admin/plans`
Create a new subscription plan.

- **Request Body**:
```json
{
  "name": "Enterprise",
  "price": 4999,
  "duration": 365,
  "description": "Dedicated business plan with full-year access.",
  "features": ["Subscription access", "Email notifications", "Priority support"],
  "isActive": true
}
```
- **Response (`201 Created`)**: `{ "success": true, "message": "Plan created successfully.", "data": { ... } }`

---

### `PUT /api/admin/plans/:id`
Update an existing subscription plan (all fields optional).

- **Response (`200 OK`)**: `{ "success": true, "message": "Plan updated successfully.", "data": { ... } }`

---

### `DELETE /api/admin/plans/:id`
Delete a subscription plan (blocked with `409` if active subscriptions currently use it).

- **Response (`200 OK`)**: `{ "success": true, "message": "Plan deleted successfully." }`

---

### `GET /api/admin/subscriptions`
List all user subscriptions (marks past-due active subscriptions as `expired`).

- **Query Params**: `status=active|expired|cancelled` (optional)
- **Response (`200 OK`)**: `{ "success": true, "count": 3, "data": [...] }`

---

### `PATCH /api/admin/subscriptions/:id/cancel`
Cancel an `active` subscription.

- **Response (`200 OK`)**: `{ "success": true, "message": "Subscription cancelled successfully.", "data": { ... } }`
- **Errors**: `404` Not found | `409` Not currently active

---

### `POST /api/admin/jobs/run-expiry`
Manually run the expiry and 7/3/1-day reminder check job.

- **Response (`200 OK`)**:
```json
{
  "success": true,
  "message": "Expiry and reminder check completed.",
  "data": {
    "expiredCount": 0,
    "remindersSent": 1,
    "remindersFailed": 0
  }
}
```
