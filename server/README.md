# RedLink Server

The RedLink server is the Express API for the [RedLink blood donation platform](https://redlinkclient.vercel.app/). It provides public donor and donation-request search, authenticated role-based operations, funding, messaging, notifications, contact email delivery, and chatbot responses.

## Features

- MongoDB-backed user, donor, donation-request, funding, messaging, and notification APIs.
- Better Auth JWT verification through the frontend's JWKS endpoint, with role-based authorization.
- Public donor/request search and admin dashboard statistics.
- Stripe funding checkout and webhook handling.
- Contact form delivery through Resend.
- Streaming Gemini chatbot with donor and donation-request search tools.

## Technology

- Node.js, Express 5, and TypeScript
- MongoDB Node.js driver
- Better Auth JWT verification with `jose`
- Stripe, Resend HTTP API, and Google GenAI (`@google/genai`)
- `tsx` for development and tests

## Local development

Requirements: Node.js, npm, and a local MongoDB service on port `27017` for development. The checked-in example targets the isolated `redlink-blood-donation-dev` database; production hosting must configure separate database variables.

```bash
cd server
npm install
```

Copy `.env.example` to `.env` and configure the values below. Then run:

```bash
npm run dev
```

The API listens on `http://localhost:5000` when `PORT` is unset (`.env.example` sets it to `10000`). For local development, set `NODE_ENV=development`, `PORT=5000`, and both `BETTER_AUTH_URL` and `CLIENT_ORIGIN` to `http://localhost:3000`, then run the Next.js client separately.

## Environment variables

| Variable | Required | Description / example |
| --- | --- | --- |
| `MONGODB_URL` | Yes | Local default: `mongodb://127.0.0.1:27017`. Set a separately managed production URI in the host environment; use a least-privilege database user. |
| `MONGODB_NAME` | Yes | Local default: `redlink-blood-donation-dev`. Set the production database name separately in the host environment. |
| `BETTER_AUTH_URL` | Yes | Public client origin whose `/api/auth/jwks` endpoint provides auth keys, e.g. `https://redlinkclient.vercel.app`. |
| `CLIENT_ORIGIN` | Yes in production | Comma-separated client origins allowed by CORS, e.g. `https://redlinkclient.vercel.app`; locally use `http://localhost:3000`. |
| `RESEND_API_KEY` | For contact email | Server-only Resend API key, e.g. `<resend-api-key>`. |
| `CONTACT_FROM_EMAIL` | For contact email | Verified sender address, e.g. `RedLink <onboarding@resend.dev>` for Resend testing mode. |
| `STRIPE_SECRET_KEY` | For funding | Server-only Stripe secret key, e.g. `sk_test_<secret-key>`. |
| `STRIPE_WEBHOOK_SECRET` | For funding webhooks | Stripe signing secret, e.g. `whsec_<webhook-secret>`, for `/api/v1/fundings/webhook`. |
| `GEMINI_API_KEY` | For chatbot | Server-only Google Gemini API key, e.g. `<gemini-api-key>`. |
| `GEMINI_MODEL_PRIMARY` | For chatbot | Primary Gemini model name, e.g. `<primary-model-name>`. |
| `GEMINI_MODEL_SECONDARY` | Optional | Fallback model name, e.g. `<secondary-model-name>`, for temporary primary-model availability errors. |
| `PORT` | Optional | HTTP port; defaults to `5000` locally. The hosting platform normally provides it. |
| `NODE_ENV` | Optional | Set to `production` in deployment. `npm run dev` enables development mode. |

Never expose MongoDB, Resend, Stripe, or Gemini credentials in client code or `NEXT_PUBLIC_` variables. In Resend testing mode, `onboarding@resend.dev` can only deliver to the email address associated with the Resend account; use a verified sender domain for other recipients.

## Checks and production build

Run from `server/`:

```bash
npm run typecheck
npm test
npm run build
npm start
```

`npm run build` compiles TypeScript to `dist/`; `npm start` runs that output. The funding integration test in `npm test` requires a local MongoDB binary and `MONGOD_BINARY` pointing to it. Individual suites can be run with scripts such as `npm run test:chat`, `npm run test:chat-safety`, `npm run test:contact`, and `npm run test:funding-stats`.

## Render deployment

The root `render.yaml` defines a Node web service with `server/` as its root directory, build command `npm install && npm run build`, start command `npm start`, and `/` health check.

1. Create or connect the Render service using the repository's `render.yaml` blueprint.
2. Configure the required environment variables in the Render service settings. Set `BETTER_AUTH_URL` to the production client origin and include that same origin in `CLIENT_ORIGIN`.
3. Configure MongoDB Atlas network access for Render and use the correct database name.
4. For funding, configure the Stripe webhook endpoint at `/api/v1/fundings/webhook` with its signing secret. Configure Resend and Gemini values if those features are enabled.
5. Deploy and check the service health endpoint and client-to-API requests.

## Current production deployment

The production API is also deployed at [redlinkserver.vercel.app](https://redlinkserver.vercel.app/). The Vercel project is `redlink_server`; configure its project root as `server/`, use the Node.js runtime, and set the build command to `npm run build`. Set the server environment variables from the table above in the Vercel project settings. The live health route and public donation-request API were verified to return HTTP 200, and a client-origin CORS preflight returned HTTP 204. The production Stripe webhook and external email/Gemini provider deliveries were not exercised as part of this audit.
