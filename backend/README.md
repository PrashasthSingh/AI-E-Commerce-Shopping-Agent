# AI Commerce Backend

A production-grade, secure **Node.js + Express.js** backend architecture for an AI E-Commerce Shopping Agent.

> **Core Philosophy**: *The AI Agent can search, rank, recommend, and create order drafts, but the Backend Server retains 100% authority over pricing, stock validation, policy limits, user approval gates, and payment execution.*

---

## 🏗️ Architecture & Modules

```text
                    React Frontend
                          │
                          │ HTTP / JSON
                          ▼
                ┌────────────────────┐
                │   Express Server   │
                └─────────┬──────────┘
                          │
          ┌───────────────┼────────────────┐
          │               │                │
          ▼               ▼                ▼
    ┌──────────┐    ┌───────────┐   ┌────────────┐
    │ AI Agent │    │  Catalog  │   │   Orders   │
    └────┬─────┘    └───────────┘   └─────┬──────┘
         │                                  │
         ▼                                  ▼
    ┌──────────┐                     ┌─────────────┐
    │ Ranking  │                     │Policy Engine│
    └──────────┘                     └──────┬──────┘
                                            │
                                     Approval Gate
                                            │
                                            ▼
                                     ┌────────────┐
                                     │  Razorpay  │
                                     │ Test Mode  │
                                     └────────────┘
                                            │
                                            ▼
                                     ┌────────────┐
                                     │ Audit Log  │
                                     └────────────┘
```

1. **Catalog Service**: Product catalog, category filtering, stock tracking, and price lookup.
2. **Ranking Engine**: Deterministic backend formula calculating match scores based on price, ratings, and user review count:
   $$\text{Final Score} = (\text{Rating}/5 \times 100 \times 0.60) + (\text{NormalizedPriceScore} \times 0.40) + \text{ReviewBonus}$$
3. **Policy Engine**: Security & safety guardrails:
   - Maximum transaction limit ($\le ₹2,000$).
   - Maximum item quantity ($\le 2$).
   - Price verification check (detects price staleness / tampering).
   - Stock sufficiency & explicit user approval requirement.
4. **Order Service & State Machine**:
   - Manages transitions: `APPROVAL_REQUIRED` $\rightarrow$ `APPROVED` $\rightarrow$ `PAYMENT_PENDING` $\rightarrow$ `PAID`.
   - Stores immutable `unit_price` snapshots at purchase time.
5. **Payment Service**: Razorpay Node SDK integration in Test Mode with HMAC-SHA256 signature verification and test mock fallback.
6. **Audit Service**: Comprehensive audit trail recording every state change, decision actor (`USER`, `AI_AGENT`, `BACKEND_POLICY`, `RAZORPAY`), and JSON metadata.

---

## 🚀 Getting Started

### 1. Installation
```bash
cd backend
npm install
```

### 2. Environment Configuration (`.env`)
```env
PORT=5000
NODE_ENV=development
MAX_TRANSACTION_LIMIT=2000
MAX_ITEM_QUANTITY=2
RAZORPAY_KEY_ID=rzp_test_your_key
RAZORPAY_KEY_SECRET=your_secret
```

### 3. Run Development Server
```bash
npm run dev
# Server runs on http://localhost:5000
```

### 4. Run Comprehensive Verification Test Suite
```bash
npm test
# Executes 15 test assertions covering end-to-end flow
```

---

## 📡 REST API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | `GET` | Health check & system status |
| `/api/products` | `GET` | Get all products |
| `/api/products/:id` | `GET` | Get product details |
| `/api/products/search` | `POST` | Filter products by category, maxPrice, minRating |
| `/api/products/recommend` | `POST` | Calculate deterministic product ranking scores |
| `/api/agent/chat` | `POST` | Send natural language prompt to AI Agent |
| `/api/orders` | `POST` | Create order draft (performs Policy Engine checks) |
| `/api/orders/:id` | `GET` | Get order status, items, and audit history |
| `/api/orders/:id/approve` | `POST` | User approves order draft for payment |
| `/api/orders/:id/reject` | `POST` | User rejects order draft |
| `/api/payments/create` | `POST` | Create Razorpay payment order for APPROVED order |
| `/api/payments/verify` | `POST` | Verify Razorpay payment signature & confirm order |
| `/api/audit` | `GET` | Get system audit log entries |
| `/api/audit/order/:id` | `GET` | Get audit trail for a specific order |
