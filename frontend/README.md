# QuickCart frontend

React 19 and Vite render the shopping, orders and audit views. Start the [API](../backend/README.md) first. From this directory run `npm ci` followed by `npm run dev`. Open [localhost:5173](http://localhost:5173).

The default API base is `http://localhost:5000/api`. For a separate deployment set `VITE_API_URL` to the backend URL including `/api` before building. Never put private credentials in frontend variables.

- `npm run lint -- --deny-warnings` checks React and JavaScript.
- `npm run build` produces the static site in `dist/`.
- `npm run preview` serves the built site for local review.

The [Chrome smoke test](../backend/scratch/checkout.browser.cjs) exercises the checkout simulator, order states and audit filtering. See the [workflow](../.github/workflows/shopping.yml) for its isolated API and browser setup.
