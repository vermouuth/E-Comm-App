# CLAUDE.md — E-Comm Frontend

Guidance for Claude Code when building and editing this frontend. Read this before making changes.

## What this is

A web storefront for the **E-Comm API**, a separate Spring Boot backend. This repo is frontend only — it never contains backend code. The API contract lives in `./api-docs.json` (OpenAPI 3.1). Treat that file as the source of truth for every endpoint, request body, and response shape. If something isn't in the spec, ask before inventing it.

## Tech stack

- **Vite + React + TypeScript** — SPA, no SSR.
- **TanStack Query** for all server state (fetching, caching, loading/error states). No raw `fetch`/`useEffect` data-loading in components.
- **React Router** for routing.
- **Tailwind CSS** for styling.
- **Axios** (or `openapi-fetch`) for the HTTP layer, configured once in a central client.

Prefer generating TypeScript types from the spec (`openapi-typescript ./api-docs.json -o src/api/types.ts`) over hand-writing them, so types can't drift from the backend.

## Backend

- Base URL: `http://localhost:8080` (dev). Put it in `VITE_API_BASE_URL`, never hardcode it in components.
- The backend must run for the app to work. The spec snapshot (`api-docs.json`) is regenerated with `curl http://localhost:8080/v3/api-docs > api-docs.json` after any endpoint change.

## Authentication — READ CAREFULLY

Auth is a **JWT stored in an HttpOnly cookie named `springE-ComApp`**, NOT a Bearer token in a header. This has hard consequences:

- **Every request must send credentials.** Configure the HTTP client globally with `withCredentials: true` (axios) or `credentials: 'include'` (fetch). Without this, all secured calls return 401 even after a successful login.
- **Do not store, read, or attach the token in JS.** The browser holds the cookie. It is HttpOnly, so JS cannot read it — do not try. There is no Authorization header to set and no interceptor needed for auth.
- **Login/logout:** `POST /api/auth/signin` sets the cookie; `POST /api/auth/signout` clears it.
- **Track auth state by asking the server, not by reading the cookie.** On app load and after login, call `GET /api/auth/user`; success ⇒ logged in, 401 ⇒ logged out. Cache this with TanStack Query and expose it via an `useAuth` hook / context.
- **Handle 401 globally:** an interceptor that catches 401 and redirects to login is fine — but it must NOT try to refresh or attach tokens.
- Ignore the "copy the cookie value and paste it into Authorize" note in the spec — that's a Swagger-UI workaround and does not apply to this app.

## CORS (backend-side reminder)

Because requests are credentialed and cross-origin, the Spring backend must set `allowCredentials(true)` and list this app's exact origin (`http://localhost:5173`). The `*` wildcard is invalid once credentials are enabled. If authed calls fail with CORS errors, this is why — flag it rather than working around it on the frontend.

## Endpoint map

**Public (no auth):**
- `GET /api/public/products` — list products
- `GET /api/public/products/keyword/{keyword}` — search
- `GET /api/public/categories`, `GET /api/public/categories/{id}`, `GET /api/public/categories/{id}/products`

**Auth:**
- `POST /api/auth/signup`, `POST /api/auth/signin`, `POST /api/auth/signout`
- `GET /api/auth/user` (current user), `GET /api/auth/username`

**Current user (auth required):**
- Cart: `GET /api/user/carts/users/cart`, `POST /api/user/carts/{productId}/quantity/{quantity}`, `DELETE /api/user/cart/product/{productId}`
- Addresses: `GET`/`POST /api/user/addresses`, `PUT /api/user/addresses/{addressId}` (set default), 
- Orders: `POST /api/user/orders/placeOrder`
- Payments: `POST /api/user/payments/checkout/{orderId}`

**Admin (auth + admin role):** everything under `/api/admin/**` — build these last, behind an admin-only section.

## Suggested structure

```
src/
  api/
    client.ts        # axios/fetch instance, withCredentials, 401 handling
    types.ts         # generated from api-docs.json — do not edit by hand
    products.ts      # query/mutation hooks per domain
    cart.ts
    auth.ts
    orders.ts
  routes/            # route components
  components/        # reusable UI
  features/          # cart, checkout, product, etc.
  hooks/
```

## Build order

Build in vertical slices, one per task, and review each diff:
1. API client + auth (login, `useAuth`, 401 redirect) — everything depends on this.
2. Product list + product detail (public).
3. Cart.
4. Addresses.
5. Checkout: place order → initiate payment. This is the most delicate flow — model the UI states on the backend's payment states (pending → processing → succeeded/failed), and preserve any idempotency behavior the API expects.
6. Admin section (last).

## Conventions

- Keep all API calls in `src/api/*` as TanStack Query hooks; components consume hooks, never call the client directly.
- Handle loading and error states for every query — no silent failures.
- Read request/response shapes from `api-docs.json`; don't guess field names.
- When a call misbehaves, inspect the actual backend response before changing frontend code — mismatches are usually contract, not UI.

## Commands

```
npm run dev       # start dev server (http://localhost:5173)
npm run build     # production build
npm run lint      # lint
```
