# RedLink Client

RedLink is a blood donation platform that helps people find donors, coordinate donation requests, and support donation-related organizations. The public site is available at [redlinkclient.vercel.app](https://redlinkclient.vercel.app/).

## Features

- Public blood donation requests and donor search with name, blood group, district, upazila, and availability filters.
- Account registration, sign-in, profiles, and role-based donor, volunteer, and admin dashboards.
- Donation request management, donor messaging, and notifications.
- Stripe funding and payment flows.
- Blood donation information chatbot and public contact form.
- Avatar uploads through ImageBB.

## Technology

- Next.js App Router, React, and TypeScript
- Better Auth with MongoDB and JWT client support
- Tailwind CSS, Framer Motion, Lucide icons, and Base UI
- Stripe Checkout integration and ImageBB uploads

## Local development

Requirements: Node.js and npm.

```bash
cd client
npm install
```

Copy `.env.example` to `.env.local`, fill in the values described below, then start the app:

```bash
npm run dev
```

The client runs at `http://localhost:3000`. The API defaults to `http://localhost:5000` in development when `NEXT_PUBLIC_API_URL` is unset; start the Express server separately.

## Environment variables

| Variable | Required | Description / example |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Production | Public Express API origin, e.g. `https://your-api.example.com`. Must be HTTPS in production. |
| `BETTER_AUTH_URL` | Production | This app's public origin, e.g. `https://redlinkclient.vercel.app`; locally use `http://localhost:3000`. |
| `BETTER_AUTH_SECRET` | Yes | Private Better Auth signing secret, e.g. `<long-random-secret>`. Keep server-side. |
| `MONGODB_URL` | Yes | MongoDB connection string. Local defaults use `mongodb://127.0.0.1:27017`; production must use its separately configured managed URI. |
| `MONGODB_NAME` | Yes | Local defaults use the isolated `redlink-blood-donation-dev` database; production must use its separately configured database name. |
| `NEXT_PUBLIC_IMAGEBB_API_KEY` | For avatar uploads | ImageBB browser upload key, e.g. `<imagebb-api-key>`. This `NEXT_PUBLIC_` value is visible to users. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | For Stripe payments | Stripe publishable key, e.g. `pk_test_<publishable-key>`. This `NEXT_PUBLIC_` value is visible to users. |
| `GITHUB_CLIENT_ID` | Optional | GitHub OAuth client ID, e.g. `<github-client-id>`. |
| `GITHUB_CLIENT_SECRET` | Optional | GitHub OAuth client secret, e.g. `<github-client-secret>`. Keep server-side. |
| `GOOGLE_CLIENT_ID` | For Google sign-in | Google OAuth 2.0 client ID, e.g. `<google-client-id>`. Keep this in the client server environment, never in a `NEXT_PUBLIC_` variable. |
| `GOOGLE_CLIENT_SECRET` | For Google sign-in | Google OAuth 2.0 client secret, e.g. `<google-client-secret>`. Keep server-side. |

Never put MongoDB credentials, `BETTER_AUTH_SECRET`, OAuth secrets, or Stripe secret keys in a `NEXT_PUBLIC_` variable.

For Google sign-in, create an OAuth 2.0 **Web application** client in Google Cloud Console. Add the app origin to Authorized JavaScript origins and this callback to Authorized redirect URIs: `https://redlinkclient.vercel.app/api/auth/callback/google`. For local development, also add `http://localhost:3000` as an origin and `http://localhost:3000/api/auth/callback/google` as a redirect URI. Set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `client/.env.local` and the client Vercel project's server-side environment variables.

## Checks and production build

Run these commands from `client/`:

```bash
npm run typecheck
npm run lint
npm run test:donor-search
npm run build
npm start
```

`npm start` serves the production build locally after `npm run build`. `npm run test:auth-db` is also available for MongoDB connection tests.

## Vercel deployment

1. Import the repository into Vercel and set the project Root Directory to `client`.
2. Use the Next.js framework preset. `client/vercel.json` specifies `npm install` and `npm run build`.
3. Add the production environment variables above in Vercel Project Settings. Set the API URL to the deployed Express origin and `BETTER_AUTH_URL` to the public client origin.
4. Deploy the project and confirm the live URL and client-to-API requests.

Keep all private credentials in server-side environment settings. The `NEXT_PUBLIC_` keys are intentionally exposed to the browser.
