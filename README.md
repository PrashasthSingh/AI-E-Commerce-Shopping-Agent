# QuickCart | Shopping agent

QuickCart turns a short shopping request into a ranked recommendation or an order draft. The Express backend owns catalog prices, order limits, inventory and checkout state. The React client lets the shopper review a draft before starting a simulated payment.

[Agent logic](backend/src/ai/agent.js) · [API reference](backend/README.md) · [Frontend](frontend/README.md) · [Automated checks](https://github.com/PrashasthSingh/AI-E-Commerce-Shopping-Agent/actions/workflows/shopping.yml)

## Try it locally

Use Node.js 22 and npm. No API keys are needed for the simulator. Start each command group in a separate terminal at the repository root.

```sh
cd backend
npm ci
npm start
```

```sh
cd frontend
npm ci
npm run dev
```

Open [QuickCart](http://localhost:5173) and check [API health](http://localhost:5000/api/health). The first backend start seeds six products in `backend/database.sqlite`. The examples below assume the initial inventory and default policies.

| Try this prompt | Expected behavior |
| --- | --- |
| Wireless headphones under ₹2,000 | Recommend P001 at ₹1,599 |
| Mechanical gaming keyboard | Recommend P005 rather than the cheaper mouse |
| Buy headphones under ₹1,300 | Return `NO_MATCH` because earbuds are a different item |
| Buy a smartwatch under ₹2,000 | Create a ₹1,899 draft awaiting approval |
| Buy wired headphones | Show the ₹2,000 spending policy blocking the ₹2,499 item |

To exercise checkout, choose **Continue to Safety & Purchase Review**, approve the draft and select a simulated outcome. A decline leaves inventory unchanged. To try again, start a new search. Open **Orders** to inspect the result or select **View Audit Timeline** to see that order's events.

## How a request becomes an order

```mermaid
flowchart TD
  Message[Shopping request] --> Parse[Extract item, budget and purchase intent]
  Parse --> Rank[Filter in-stock items and rank matches]
  Rank --> Match{Match found?}
  Match -->|No| Empty[Explain no match]
  Match -->|Yes| Buy{Purchase intent?}
  Buy -->|No| Show[Show recommendation]
  Show -->|Review| Policy
  Buy -->|Yes| Policy{Price, quantity, stock and total allowed?}
  Policy -->|No| Block[Show policy reason]
  Policy -->|Yes| Draft[Save draft and price snapshot]
  Draft --> Approval{Shopper approves?}
  Approval -->|No| Cancel[Cancel draft]
  Approval -->|Yes| Payment[Create pending payment]
  Payment --> Verify{Verified result?}
  Verify -->|Declined| Failed[Record failure without reducing stock]
  Verify -->|Accepted| Paid[Commit payment, order and stock together]
```

### Tool calls and ranking

The current [chat handler](backend/src/ai/agent.js) uses deterministic keyword and budget parsing. It runs without an LLM. The prompt template is separate from the active request path.

| [Tool](backend/src/ai/tools.js) | Role |
| --- | --- |
| `recommend_product` | Chat calls this to filter the catalog and rank candidates by price, rating and review volume. |
| `create_order` | A purchase request calls this with the selected SKU, quantity and price. The service validates the draft again. |
| `search_products`, `get_product`, `get_order_status` | Available helpers for explicit lookups. The chat flow does not invoke them automatically. |

The [ranker](backend/src/services/ranking.service.js) defaults to 60% rating and 40% price, adds up to five points for reviews and caps the score at 100. The [policy service](backend/src/services/policy.service.js) checks the catalog price, available stock, positive integer quantity, two-item limit and ₹2,000 default order limit.

### Example request

```bash
curl -sS http://localhost:5000/api/agent/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"Buy wireless headphones under ₹2,000"}'
```

Look for `action: ORDER_CREATED`, `status: APPROVAL_REQUIRED`, an order ID and amount 1599. Approval and payment are separate API calls. See the [endpoint table](backend/README.md#rest-api-reference).

## Verify changes

```sh
(cd backend && npm test)
(cd frontend && npm run lint -- --deny-warnings && npm run build)
```

The [smoke suite](backend/scratch/test_backend.js) covers the API from health checks to the audit trail. [Regression tests](backend/scratch/regression.test.js) exercise item matching, budgets, invalid quantities, payment outcomes, concurrent confirmations and rollback. Each test process uses in-memory SQLite and mock payments. [GitHub Actions](.github/workflows/shopping.yml) also drives the production frontend build in Chrome against an isolated API.

## Scope

This is a shared demo catalog with a single SQLite database. It has no individual user sessions. Use fictional shopping requests because prompts and order events appear in the shared audit view. The UI supports simulated checkout only. The optional Razorpay SDK path is separate and is not exercised by these tests.
