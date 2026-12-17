# Gadget Hub

Gadget Hub is a MERN online electronics storefront. It provides public product browsing, customer accounts and orders, and admin tools for catalog, inventory, customer, order, and store management. The React single-page app is built with Vite; the Express API uses MongoDB.

## Technologies

- React 18, React Router, Vite, Tailwind CSS, and DaisyUI
- Node.js, Express 5, and MongoDB
- Argon2id password hashing, signed JWT session cookies, and Stripe Checkout
- Node.js built-in `node:test` runner and `node:assert/strict`

## Requirements

- Node.js 20.19 or later (use a current Node.js LTS release)
- npm
- MongoDB locally or a MongoDB Atlas cluster

## Installation

```powershell
npm ci
Copy-Item .env.example .env
```

Edit `.env` before starting the API. Never commit `.env`; it is ignored by Git. The same file is used by the backend and Vite loads only `VITE_`-prefixed values into browser code.

## Environment variables

| Variable | Used by | Description |
|---|---|---|
| `MONGODB_URI` | Backend only | MongoDB connection string. Keep credentials private. |
| `MONGODB_DB` | Backend only | Database name. |
| `PORT` | Backend only | Express listening port; defaults to `5000`. |
| `CLIENT_ORIGIN` | Backend only | Exact storefront origin, with no trailing slash or path. HTTPS is required unless `NODE_ENV=development`. |
| `NODE_ENV` | Backend only | Set to `development` locally and `production` when deployed. |
| `TRUST_PROXY_HOPS` | Backend only | Trusted reverse-proxy hop count; defaults to `0`. |
| `JWT_SECRET` | Backend only | Random secret of at least 32 bytes. Never expose it to Vite. |
| `JWT_EXPIRES_IN` | Backend only | Positive session duration such as `1h` or `1d`. |
| `AUTH_COOKIE_SAME_SITE` | Backend only | `lax`, `strict`, or `none`. Prefer `lax`; `none` requires HTTPS. |
| `TRUST_PROXY_HOPS` | Backend only | Trusted reverse-proxy hop count. Defaults to `0`; configure only for the actual deployment topology. |
| `ADMIN_EMAIL` | Admin seed script only | Email for the one-time initial admin bootstrap. |
| `ADMIN_PASSWORD` | Admin seed script only | Unique password, at least 12 characters and meeting the registration password policy. |
| `CLOUDINARY_CLOUD_NAME` | Backend only | Cloudinary account name for image uploads. |
| `CLOUDINARY_API_KEY` | Backend only | Private Cloudinary API key. |
| `CLOUDINARY_API_SECRET` | Backend only | Private Cloudinary API secret. |
| `STRIPE_SECRET_KEY` | Backend only | Private Stripe API key. |
| `STRIPE_WEBHOOK_SECRET` | Backend only | Secret used to verify Stripe webhook signatures. |
| `STRIPE_CURRENCY` | Backend only | Three-letter Stripe currency; defaults to `bdt`. |
| `VITE_API_BASE_URL` | Frontend build | Public API origin, for example `http://localhost:5000` locally or the HTTPS API origin when deployed. This is public configuration, not a secret. |

Never put MongoDB credentials, JWT secrets, admin passwords, Cloudinary secrets, or private Stripe credentials in any `VITE_` variable. Values prefixed with `VITE_` are embedded in the client build and visible to users. `.env.example` contains placeholders only; replace them with local or deployment-specific values.

### Local environment example

For local development, set these values in `.env`:

```dotenv
NODE_ENV=development
PORT=5000
CLIENT_ORIGIN=http://localhost:5173
VITE_API_BASE_URL=http://localhost:5000
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=gadget_hub
JWT_SECRET=<generate-a-random-secret-at-least-32-bytes>
JWT_EXPIRES_IN=1h
AUTH_COOKIE_SAME_SITE=lax
TRUST_PROXY_HOPS=0
```

Add image and payment credentials only if using those integrations. For a local MongoDB installation, ensure the database is running. For Atlas, use the Atlas connection URI, create a restricted application database user, and allow network access only from the backend's known egress addresses.

## Development

Run the API and frontend in separate terminals:

```powershell
npm run server:dev
npm run dev
```

Open the Vite URL printed in the terminal (normally `http://localhost:5173`). The API listens on port `5000` by default. The API health check is `GET http://localhost:5000/api/health`; it returns `200` when MongoDB responds to a ping and `503` when the database is unavailable.

Useful commands:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run server` | Start the Express API. |
| `npm run server:dev` | Start the API with Node watch mode. |
| `npm run test:backend` | Run backend and frontend utility tests. |
| `npm run build` | Create the optimized frontend in `dist/`. |
| `npm run preview` | Serve the production frontend build locally. |
| `npm run seed:admin` | Create the initial admin using `ADMIN_EMAIL` and `ADMIN_PASSWORD`. |
| `npm run seed:catalog` | Run the catalog seed script. |

## Admin bootstrap

1. Configure a reachable MongoDB instance, `MONGODB_URI`, and `MONGODB_DB`.
2. Set `ADMIN_EMAIL` and a unique, policy-compliant `ADMIN_PASSWORD` in the private backend environment.
3. Run `npm run seed:admin` once.
4. Remove the bootstrap password from the environment or secret store after use. The seed script refuses to create another admin and stores an Argon2id hash, not the plaintext password.

Do not set `ADMIN_PASSWORD` in a `VITE_` variable or expose it in frontend hosting configuration.

## API reference

All endpoints are under `/api`. JSON request bodies use `Content-Type: application/json`, except multipart image uploads and the Stripe webhook. The browser sends the session cookie with credentialed requests. State-changing requests must include an `Origin` exactly matching `CLIENT_ORIGIN`; requests without a matching origin receive `403`. The Stripe webhook is signature-verified separately.

| Method | Path | Access | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | API and MongoDB health. |
| `POST` | `/auth/register` | Public | Register a customer. |
| `POST` | `/auth/login` | Public | Sign in and set the HttpOnly session cookie. |
| `POST` | `/auth/logout` | Authenticated | Revoke the current session and clear its cookie. |
| `GET` | `/auth/me` | Authenticated | Get the current user. |
| `GET` | `/catalog/products` | Public | Browse/search/filter/sort products. |
| `GET` | `/catalog/categories` | Public | List categories. |
| `POST` | `/orders` | Customer | Place an order. Prices and stock are checked by the API. |
| `GET` | `/my-orders` | Customer | List the signed-in customer's orders. |
| `GET` | `/my-orders/:id` | Customer | Read an order belonging to the signed-in customer. |
| `GET` | `/profile` | Authenticated | Read the signed-in user's profile. |
| `PATCH` | `/profile` | Authenticated | Update profile details. |
| `POST` | `/profile/password` | Authenticated | Change password. |
| `POST` | `/profile/avatar` | Authenticated | Upload a profile image as multipart form data. |
| `GET` | `/settings/public` | Public | Read public storefront settings. |
| `POST` | `/payments/stripe/checkout` | Customer | Create a Stripe Checkout session. |
| `POST` | `/payments/stripe/webhook` | Stripe webhook | Receive signed Stripe events. |
| `GET`, `POST`, `PUT`, `PATCH`, `DELETE` | `/admin/...` | Admin | Manage products, categories, inventory, analytics, store settings, orders, customers, and image uploads. |

Admin paths include `/admin/access`, `/admin/products`, `/admin/categories`, `/admin/inventory`, `/admin/inventory/:id/adjustments`, `/admin/analytics/{overview,sales,orders,top-products,inventory}`, `/admin/settings`, `/admin/orders`, and `/admin/customers`. Every admin API checks the current database user status and role; hiding admin UI controls is not an authorization boundary.

## Testing

The existing suite uses Node.js built-in testing APIs; no separate Jest, Vitest, Mocha, Postman, or browser-test framework is configured. API integration tests use local Express servers and Node's `fetch`, providing an automated API-client equivalent.

```powershell
npm run test:backend
npm run build
```

The tests cover registration and duplicate emails, Argon2id, login/session expiration and revocation, cookie attributes, rate limiting, backend role checks, customer order privacy, catalog and inventory behavior, payment hooks, and security-origin enforcement. The suite does not automate every interactive browser flow; perform storefront and admin UI smoke testing against a staging database before a release.

## Deployment

The repository is prepared for a single-project Vercel deployment. It builds the React app and runs the Express API from `api/index.js`; unknown client routes are rewritten to `index.html`.

### Vercel setup

1. Push the project to GitHub and import it in Vercel.
2. Vercel should detect the `buildCommand`, `outputDirectory`, and API function from `vercel.json`.
3. Add the private environment variables in Vercel: `MONGODB_URI`, `MONGODB_DB`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `AUTH_COOKIE_SAME_SITE=none` or `lax`, `TRUST_PROXY_HOPS=1`, and `NODE_ENV=production`.
4. Set `CLIENT_ORIGIN` to the exact final HTTPS domain, such as `https://gadget-hub.vercel.app`. Add `https://www.<custom-domain>` if a second exact domain is used.
5. Leave `VITE_API_BASE_URL` empty for same-origin API requests, or set it only if intentionally hosting the API on another origin.
6. Add Cloudinary and Stripe variables only if those integrations are used. Configure the Stripe webhook at `https://<domain>/api/payments/stripe/webhook`.
7. Allow network access for Vercel serverless functions in MongoDB Atlas. Atlas will often require `0.0.0.0/0` unless an enterprise static-IP or VPC solution is used.
8. Deploy, then verify `https://<domain>/api/health`, sign in, and run the Stripe test checkout when configured.

The API uses a single exact `CLIENT_ORIGIN` for credentialed CORS and rejects mismatched/missing `Origin` headers on state-changing requests. `AUTH_COOKIE_SAME_SITE=lax` is recommended. `none` is only suitable for a genuinely cross-site frontend/API deployment, requires HTTPS, and remains protected by the server Origin check.

### MongoDB Atlas

- Create a dedicated application database user with only the permissions required for the application database and collection/index management; do not use an Atlas project owner account as the runtime user.
- Restrict Atlas network access to the backend's static egress IP/CIDR where possible; avoid broad `0.0.0.0/0` access.
- The application creates unique normalized-email, session-ID, and session-expiry indexes and supporting query indexes at runtime. Confirm index creation during staging startup.
- Enable Atlas automated backups or configure scheduled snapshots/PITR appropriate to the business recovery objectives. Test restore procedures and restrict backup access.
- Use TLS-protected MongoDB connections and rotate database credentials if they are exposed.

## Known limitations

- Full end-to-end browser regression coverage is not configured; UI flows need a staging smoke test.
- MongoDB-backed startup and health checks require valid deployment credentials and Atlas network access.
- Production hosting, DNS, TLS certificates, Stripe webhook delivery, and database backup restoration must be configured and verified in the target environment; they cannot be claimed complete locally.
