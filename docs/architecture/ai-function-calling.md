# RedLink AI Function Calling Audit

## Scope and findings

This audit covers read-only donor search and donation-request lookup for future Gemini function calling. No source code, API behavior, or database data was changed.

The chat endpoint is mounted at `POST /api/v1/chat`. It currently accepts a message and optional bounded user/assistant history, sends an Interactions API request through the shared Gemini client, and streams text deltas as SSE. The service sets `store: false`, so the supplied history is request context and is not persisted by the Interactions API.

## Reusable read-only functions

### 1. Public donor search

**Function:** `searchPublicDonors(query)` in `server/src/modules/users/users.service.ts`

**Existing endpoint:** `GET /api/v1/users/search` (public; no authentication middleware)

**Parameters and validation:** `DonorSearchQuery`, parsed by `donorSearchQuerySchema` in `users.model.ts`:

- `search`: optional name substring, trimmed, up to 100 characters.
- `bloodGroup`: optional supported blood group.
- `district`, `upazila`: optional non-empty location strings, each up to 100 characters.
- `donationAvailability`: optional `"true"` or `"false"`, transformed to boolean.
- `page`: integer >= 1, default 1.
- `limit`: integer 1–100, default 10.

**Response:** `{ donors, pagination }`. Each donor contains only `id`, `name`, `image`, `bloodGroup`, `district`, `upazila`, and `donationAvailability`. Pagination contains `page`, `limit`, `total`, and `totalPages`.

**Authorization/privacy:** Public access. The service always filters to `role: "donor"` and `status: "active"`; it uses a MongoDB projection and maps the result to public fields. Email, medical history, emergency contact, phone, and account status are not returned. This service is reusable directly from the chat module and preserves the existing public-field allowlist and query logic.

### 2. Public donation-request listing

**Function:** `loadPublicDonationRequests(query)` in `server/src/modules/donation-requests/donation-requests.service.ts`

**Existing endpoint:** `GET /api/v1/donation-requests/public` (public; registered before the router's `requireAuth` middleware)

**Parameters and validation:** `publicDonationRequestsQuerySchema`, derived from `donationRequestsQuerySchema` in `donation-requests.model.ts`:

- `search`: optional trimmed non-empty text.
- `bloodGroup`: optional supported blood group.
- `page`: integer >= 1, default 1.
- `limit`: integer 1–100, default 10.

The service always restricts the query to `status: "pending"`. Search covers recipient name, district, upazila, and blood group.

**Response:** `{ requests, pagination }`. Public requests contain only `id`, `recipientName`, `recipientDistrict`, `recipientUpazila`, `bloodGroup`, `donationDate`, `donationTime`, and `status`; pagination has the same shape as donor search.

**Authorization/privacy:** Public access to pending requests only. The projection omits requester identity/contact, hospital, address, request message, and assigned donor information. Reuse this function for a list tool rather than querying MongoDB or rebuilding its filters.

### 3. Donation-request details

**Function:** `loadDonationRequestById(id, currentUser)` in `donation-requests.service.ts`

**Existing endpoint:** `GET /api/v1/donation-requests/:id` (authentication required)

**Parameters and validation:** Route parameter `id` is parsed by `donationRequestIdSchema`, which checks MongoDB ObjectId validity. `currentUser` is supplied by existing Better Auth-backed `requireAuth` middleware.

**Response and authorization:** The result depends on the caller. Admins receive the full `DonationRequestResponse`, including requester email and assigned donor contact fields. Volunteers receive the full response except donor phone. A donor receives their own request; for another donor's pending request, the response is reduced to the public fields plus `hospitalName`; other non-owned statuses return 403. Missing records return `null` (the controller maps this to 404).

There is **no public-safe request-details service/API** today. Do not call this function with a fabricated user or pass its role-dependent response to a public chatbot. Add a small public read-only lookup inside the existing donation-request service that returns an explicit allowlist (preferably the `PublicDonationRequest` shape, optionally `hospitalName` only if approved as public) before exposing a details tool. Validate the tool's ID with the existing `donationRequestIdSchema`.

## Recommended integration plan

1. Keep tools in the existing `server/src/modules/chat/` module. Add only read-only declarations for donor search, pending-request listing, and—after the safe details lookup above exists—public request details.
2. Have Gemini request a tool call through `geminiClient.interactions.create()`. The server should dispatch only known function names; never run model-provided code, Mongo queries, arbitrary URLs, or write operations.
3. Validate every tool argument on the server with the existing Zod query/ID schemas. Call `searchPublicDonors` and `loadPublicDonationRequests` directly, so their filters, pagination, donor-active rules, and projections remain the source of truth. Do not call controller functions or make loopback HTTP requests.
4. Return only the public service result to Gemini. For request details, use the new safe lookup rather than the authenticated, role-dependent `loadDonationRequestById` response.
5. Keep the current SSE output contract. Stream model text deltas as now; handle function-call events server-side, provide the validated function result to the Interactions API, and continue the interaction until final text output. Do not expose tool arguments or private data in SSE events.
6. Keep the chat endpoint's current public access policy. Apply existing validation and abuse controls to every model/tool turn; function calls must not confer user identity or authorization.

## Files likely needed when implementation is approved

- `server/src/modules/chat/chat.model.ts` — Zod argument schemas/types for the allowed tools.
- `server/src/modules/chat/chat.service.ts` — tool declarations and strict allowlisted dispatch; direct reuse of donor/request services.
- `server/src/modules/donation-requests/donation-requests.service.ts` — one public-safe details lookup, if details lookup is required.
- Focused tests under `server/tests/` for tool argument validation, allowlist rejection, public projections, paging, and request-detail privacy.

No endpoint or tool should create, update, or delete donor or donation-request data.
