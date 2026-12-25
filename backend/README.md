# QuickCart API

[Setup and walkthrough](../README.md) · [Order service](src/services/order.service.js) · [Payment service](src/services/payment.service.js)

Use Node.js 22. Run `npm ci` and `npm start` in this directory. Run `npm test` for the isolated HTTP smoke and regression suites.

## Configuration

The defaults are port 5000, `MAX_TRANSACTION_LIMIT=2000` and `MAX_ITEM_QUANTITY=2`. Leave Razorpay variables unset for local simulation. The React simulator requires the demo configuration. If configuring the SDK separately, use only test credentials on the backend. SDK errors do not switch a provider order to the simulator.

## State and storage

A draft starts at `APPROVAL_REQUIRED`. Approval moves it to `APPROVED`, while rejection moves it to `CANCELLED`. Checkout creates a matching pending transaction and moves the order to `PAYMENT_PENDING`. Read the verification response's `success` and `status` fields to distinguish `PAID` from `PAYMENT_FAILED`.

The [database helper](src/db/connection.js) queues standalone statements and transactions on one SQLite connection. A confirmation updates the pending transaction, order and stock in one commit. A stock failure rolls back those writes. Audit records are written separately.

## REST API reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | `GET` | Health check & system status |
| `/api/products` | `GET` | Get all products |
| `/api/products/:id` | `GET` | Get product details |
| `/api/products/search` | `POST` | Filter products by category, maxPrice, minRating |
| `/api/products/recommend` | `POST` | Calculate deterministic product ranking scores |
| `/api/agent/chat` | `POST` | Send natural language prompt to AI Agent |
| `/api/orders` | `GET` | Latest 100 demo orders with item summaries |
| `/api/orders` | `POST` | Create order draft (performs Policy Engine checks) |
| `/api/orders/:id` | `GET` | Get order status, items, and audit history |
| `/api/orders/:id/approve` | `POST` | User approves order draft for payment |
| `/api/orders/:id/reject` | `POST` | User rejects order draft |
| `/api/payments/create` | `POST` | Create Razorpay payment order for APPROVED order |
| `/api/payments/verify` | `POST` | Verify Razorpay payment signature & confirm order |
| `/api/audit` | `GET` | Get system audit log entries |
| `/api/audit/order/:id` | `GET` | Get audit trail for a specific order |
