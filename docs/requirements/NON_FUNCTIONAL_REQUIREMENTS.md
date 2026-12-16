# Non-Functional Requirements — RedLink

This document defines the non-functional requirements for **RedLink** derived from `Assignment-10_CAT_0002` and the specified technology stack.

---

## 1. Security

| Requirement | Description | Tier |
| :--- | :--- | :--- |
| **Credential Protection** | All frontend configuration keys and MongoDB credentials must be stored in environment variables and never hardcoded in source code or committed to repositories. | Mandatory |
| **Authentication** | User authentication must be managed via **Better Auth** with the **MongoDB Adapter**. | Mandatory |
| **Private Route Protection** | Private routes (dashboard pages, donation request details, funding page) must require an authenticated session and redirect unauthenticated users to the login page. | Mandatory |
| **JWT API Protection** | Private Express.js backend APIs must verify a valid **JWT** token on incoming requests. | Challenge |
| **Role-Based Access Control (RBAC)** | Backend APIs and UI actions must enforce role permissions (**Donor**, **Volunteer**, **Admin**) so unauthorized roles cannot perform restricted operations. | Mandatory |
| **Account Status Enforcement** | Blocked users must be prevented from creating donation requests at both UI and API levels. | Mandatory |
| **Payment Security** | Financial transactions on the Funding page must be processed securely through **Stripe** without exposing secret keys to the client. | Mandatory |
| **Data Privacy on Read-Only Fields** | Sensitive/immutable fields (`email` on profile edit, `requester name`/`requester email` on request creation, `donor name`/`donor email` on donation confirmation) must be protected from tampering. | Mandatory |

---

## 2. Performance

- **Client/Server Responsiveness:** Pages and API endpoints should respond promptly without blocking errors or timeouts (no `504` gateway timeout errors in production).
- **Efficient Data Loading:** Donation request tables and user tables should support pagination (Challenge) to avoid rendering excessively large datasets at once.
- **Image Optimization & Upload:** User avatars are uploaded externally to **ImageBB** during registration rather than storing large binary blobs in MongoDB.

---

## 3. Scalability

- **Modular Backend Architecture:** The Express.js backend must follow a **modular pattern** (separating routes, controllers, services, middlewares, and models/schemas) so new features (such as analytics or additional payment/AI modules) can be added cleanly.
- **Database Design:** MongoDB collections (users, donation requests, funding records, Better Auth session/account collections) should be structured to support growing user and request volumes with indexed queries for status, blood group, district, and upazila filtering.

---

## 4. Maintainability

- **Type Safety:** Both Next.js (App Router) and Express.js use **TypeScript** to catch type errors early and improve maintainability.
- **UI Consistency:** Built with **Shadcn UI** using a consistent color theme, typography (font, size, color), button styles, uniform image sizes, equal-height/width cards, and balanced spacing across all pages.
- **Originality:** The codebase and UI design must be completely original and not copied from module/conceptual/assignment templates.
- **Version Control Discipline:**
  - Minimum **20 meaningful commits** with descriptive messages on the client repository.
  - Minimum **12 meaningful commits** with descriptive messages on the server repository.
- **Documentation:** Maintain an up-to-date `README.md` containing the project name, purpose, live URL, key features, and npm packages used.

---

## 5. Responsiveness & UI Standards

- **Multi-Device Responsiveness:** Both the public website and the private dashboard must be fully responsive across **mobile**, **tablet**, and **desktop** viewports.
- **Dashboard Layout:**
  - Must use a **sidebar** layout (not a top navbar).
  - Must be full-width with a consistent color theme.
  - Must include a user profile section and quick data visualization charts/graphs (note: daily, weekly, and monthly donation request charts on the Admin Dashboard are listed as an Optional Task in the assignment).
- **Visual Design Quality:**
  - Pleasing color contrast, proper alignment, and clean spacing suitable for recruiter review.
  - Use the updated **X** logo instead of the legacy Twitter bird icon.

---

## 6. Reliability

- **Route Reload Stability:** Reloading the browser on **any** route (public or private) must not throw 404 or application errors.
- **Session Persistence on Reload:** Reloading a **private route** while logged in must preserve the authenticated session and **must not** redirect the user to the login page.
- **Production Stability:** Production deployment must operate without **CORS**, **404**, or **504** errors, and the live landing page must load cleanly without console or runtime errors.

---

## 7. Deployment Requirements

- **Frontend Live Deployment:** Deployed Next.js application accessible via a public Live Site Link.
- **Backend Production Deployment:** Deployed Express.js server configured with proper CORS origins for the frontend live URL and environment variables for MongoDB, JWT, Better Auth, and Stripe.
- **Submission Readiness:** Separate Client-Side and Server-Side GitHub repositories (or clearly documented links per submission guidelines) with working live URL and pre-configured Admin credentials.

---

## 8. Open Questions

1. **Better Auth + JWT Architecture**: Since Better Auth handles authentication via its MongoDB adapter and Challenge Requirement 10 mandates JWT verification on Express.js private APIs, the exact mechanism for issuing/verifying JWTs alongside Better Auth sessions (e.g., Better Auth JWT plugin vs. custom token exchange endpoint) needs to be finalized in Phase 2.
2. **Hosting Targets**: The assignment does not mandate specific hosting providers (e.g., Vercel for Next.js, Render/Railway/Vercel for Express.js, MongoDB Atlas for database). Confirm preferred deployment targets before Phase 2/deployment.
