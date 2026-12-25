# RedLink Express API

The Express server runs from `server/`.

## Render settings

- Root Directory: `server`
- Runtime: Node
- Build Command: `npm install && npm run build`
- Start Command: `npm start`
- Health Check Path: `/`
- Environment: `Production`
- Port: leave to Render; set `PORT` automatically

Render may omit `PORT`; the server reads `process.env.PORT` and falls back to
port `5000` for local development.

## Required environment variables

| Variable | Purpose |
| --- | --- |
| `MONGODB_URL` | MongoDB Atlas connection string |
| `MONGODB_NAME` | MongoDB database name |
| `BETTER_AUTH_URL` | Deployed Vercel frontend origin |
| `CLIENT_ORIGIN` | Comma-separated Vercel origins allowed by CORS |

Recommended production variables:

- `NODE_ENV=production`
- `RESEND_API_KEY`
- `CONTACT_FROM_EMAIL`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `GEMINI_API_KEY`
- `GEMINI_MODEL_PRIMARY`
- `GEMINI_MODEL_SECONDARY`

`RESEND_API_KEY`, `CONTACT_FROM_EMAIL`, `STRIPE_SECRET_KEY`,
`STRIPE_WEBHOOK_SECRET`, and `GEMINI_API_KEY` are server-only secrets.
Never add them to `NEXT_PUBLIC_*` variables or the Vercel frontend.

## MongoDB and JWT authentication

Configure MongoDB Atlas network access for Render and use an Atlas user scoped
to this database. `BETTER_AUTH_URL` must exactly match the frontend origin whose
`/api/auth` routes issue JWTs. The backend retrieves `/api/auth/jwks` from that
origin and verifies the issuer and audience.

## Contact form email

The public contact endpoint sends messages through Resend. Configure
`RESEND_API_KEY` and `CONTACT_FROM_EMAIL` in the server environment. The current
testing sender is `RedLink <onboarding@resend.dev>`. Resend only permits that
testing sender to deliver to the email address on the Resend account. Since the
recipient is fixed to `mdmahadih673@gmail.com`, that must be the Resend account
email for testing delivery. Otherwise, verify a domain in Resend and use a sender
address on that verified domain.

## Checks

```bash
npm run typecheck
npm test
npm run build
```
