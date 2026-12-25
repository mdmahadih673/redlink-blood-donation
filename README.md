# RedLink Frontend

Next.js frontend for the RedLink blood donation platform.

## Local development

```bash
npm install
npm run dev
```

For the local Express API, set `NEXT_PUBLIC_API_URL=http://localhost:5000`.
Better Auth is served from `/api/auth` on this Next.js application.

## Vercel settings

- Repository root or Vercel Root Directory: `client`
- Framework preset: Next.js
- Install command: `npm install`
- Build command: `npm run build`
- Output directory: leave as the Next.js default

## Required environment variables

Set these in the Vercel project environment (Production and Preview as needed):

| Variable | Scope | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Public | Deployed Express backend origin, for example `https://api.example.com` |
| `BETTER_AUTH_URL` | Server | Public frontend origin, for example `https://your-project.vercel.app` |
| `BETTER_AUTH_SECRET` | Server | Better Auth signing secret |
| `MONGODB_URL` | Server | MongoDB Atlas connection string used by Better Auth |
| `MONGODB_NAME` | Server | MongoDB database name |
| `NEXT_PUBLIC_IMAGEBB_API_KEY` | Public | Browser-side ImageBB upload key |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Public | Stripe publishable key |

Optional GitHub sign-in variables:

- `GITHUB_CLIENT_ID`
- `GITHUB_CLIENT_SECRET`

Google sign-in variables:

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

In Google Cloud Console, use an OAuth 2.0 Web application client and add `https://redlinkclient.vercel.app/api/auth/callback/google` as an authorized redirect URI. For local development, add `http://localhost:3000/api/auth/callback/google`. Set `BETTER_AUTH_URL` to the matching app origin.

Do not set `RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `STRIPE_SECRET_KEY`, or
`STRIPE_WEBHOOK_SECRET` in the frontend. Those values belong only to the Express
backend deployment.

The frontend requires `NEXT_PUBLIC_API_URL` to be an absolute HTTPS URL in
production. Local development alone may use `http://localhost:5000`.

## Checks

```bash
npm run typecheck
npm run lint
npm run build
```
