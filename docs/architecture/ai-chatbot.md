# RedLink Gemini Chatbot Plan

## Findings

- The requirements call for a public blood-donation chatbot covering eligibility, preparation, the donation process, and aftercare. Responses must include a reminder to consult a healthcare professional for personal medical advice.
- The design docs specify a floating chat widget. The current frontend has no chatbot component; `src/app/layout.tsx` mounts `AppShell` and the shared toast UI, making the root layout the simplest widget mount point.
- The current backend has no chatbot module or AI SDK. Express uses the existing `routes -> controller -> service -> model` module pattern and mounts versioned APIs under `/api/v1`.
- Existing donor search and donation-request services already contain the relevant query and business rules. Public donor search returns a restricted public projection.
- Active authentication differs from older architecture prose: Next.js owns Better Auth; Express `requireAuth` forwards the session cookie to Next.js and resolves the user from MongoDB. The public chatbot should not require authentication. Any future user-specific tool must use the existing Express service and authorization rules.
- No MongoDB chatbot collections or general rate-limiting middleware currently exist. No source files or dependencies were changed for this plan.

## Proposed MVP

1. Add `@google/genai` to the **server** dependencies only. Keep the API key on Express; do not send it to Next.js.
2. Add `server/src/modules/chatbot/` with:
   - `chatbot.model.ts`: Zod validation and request/response types.
   - `chatbot.controller.ts`: validate input and return the existing `{ reply }` response shape.
   - `chatbot.service.ts`: call Gemini, add the canonical blood-donation safety instructions, and append the medical disclaimer to replies.
   - `chatbot.route.ts`: expose the public `POST /api/v1/chatbot` endpoint.
3. Extend the request compatibly: retain required `message` and optionally accept a bounded recent `history` containing only user/assistant turns. Reject system/developer roles, oversized messages, and excessive history. Keep the initial MVP stateless; do not create MongoDB collections until persistent chatbot history is explicitly needed.
4. Add `src/components/chatbot/ChatbotWidget.tsx` using the existing React, Framer Motion, and RedLink UI conventions. Mount it from `src/app/layout.tsx` so it is available on public and dashboard pages without changing authentication or routing.
5. Keep the first release as Q&A only. Add future function calling behind an explicit server-side allowlist in the chatbot service; Gemini must never execute arbitrary code, MongoDB queries, or URLs.

## Future Tool Boundaries

- **Donor search:** call the existing donor-search service with validated filters and return only its public fields. Never provide email, medical history, emergency contact, or other private user data to Gemini.
- **Donation-request assistance:** help prepare a draft and link the user to the existing request form. Do not create or update a request from a model tool call. Any later write flow must require an authenticated user, explicit confirmation, and the existing request validation and ownership rules.
- Validate every tool argument on the server and re-check authorization independently of the model’s requested action.

## Configuration and Security

- Required server-only variable: `GEMINI_API_KEY`.
- Optional server-only variable: `GEMINI_MODEL` if deployments need to select a supported model; otherwise keep the model choice in backend configuration.
- Do not add any `NEXT_PUBLIC_*` Gemini variable. Keep existing MongoDB, Better Auth, Stripe, and origin configuration unchanged.
- Bound request size, history length, output size, and request duration. Add public-route abuse protection before release; no rate limiter is currently installed, so evaluate an Express-compatible rate-limit dependency or enforce an equivalent limit at the deployment gateway.
- Return generic provider errors to the browser; never log API keys, full private profiles, or raw credentials. Keep medical responses educational and avoid diagnosis or claims of individual eligibility.

## Files Expected for Implementation

| Area | Expected files |
| --- | --- |
| Backend module | `server/src/modules/chatbot/chatbot.model.ts`, `chatbot.controller.ts`, `chatbot.service.ts`, `chatbot.route.ts` |
| Backend registration/config | `server/src/routes/index.ts`, `server/package.json`, server environment example/documentation if present |
| Frontend widget | `client/src/components/chatbot/ChatbotWidget.tsx`, `client/src/app/layout.tsx` |
| Verification | focused chatbot tests under `server/tests/` and frontend checks using the existing scripts |

Implementation should first verify the frontend repository/branch and its current files; the workspace also contains a separate frontend worktree. Preserve unrelated working-tree changes.

## Verification Plan

- Backend: test valid and invalid input, bounded history, provider failures, disclaimer presence, and public route behavior; run TypeScript check and build.
- Frontend: check open/close, sending, loading, error, keyboard/mobile behavior, and reduced-motion support; run lint, TypeScript check, and production build.
- Future tools: test public donor-field allowlisting, request ownership/role checks, invalid arguments, and explicit confirmation before any write operation.
