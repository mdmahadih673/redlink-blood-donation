# Project Structure — RedLink

> **Phase 2 — Step 2:** Project Structure Planning  
> **Project:** RedLink — *Connecting Lives, Saving Lives.*  
> **Inputs:** `docs/requirements/*` and `docs/architecture/ARCHITECTURE_DECISIONS.md`

---

## 1. Repository & Top-Level Layout

Per `Assignment-10_CAT_0002` submission requirements (separate **Client-Side GitHub Repository** and **Server-Side GitHub Repository**), a **dual-repository workflow** is recommended. In this planning document, `client/` and `server/` are planning-level directory names inside the current workspace—not necessarily a single Git repository—while shared planning documents remain inside the current workspace's `docs/` directory:

```text
redlink-blood-donation/
├── docs/                       # Phase 1 & Phase 2 planning and architecture docs
│   ├── requirements/           # Phase 1 requirement analysis documents
│   └── architecture/           # Phase 2 architecture & structure documents
├── client/                     # Next.js (App Router + TypeScript) frontend
└── server/                     # Express.js (TypeScript + modular) backend
```

> **Note:** Each of `client/` and `server/` should map to its own standalone GitHub repository for submission, while `docs/` stays in the current workspace as the shared planning reference.

---

## 2. Next.js Frontend Structure (`client/`)

```text
client/
├── src/
│   ├── app/
│   │   ├── (public)/                   # Public pages with shared top Navbar & Footer
│   │   │   ├── page.tsx                # Home page (/)
│   │   │   ├── donation-requests/      # Public pending donation requests
│   │   │   ├── search/                 # Public donor search (Challenge)
│   │   │   └── layout.tsx
│   │   ├── (auth)/                     # Authentication pages
│   │   │   ├── login/page.tsx
│   │   │   ├── register/page.tsx
│   │   │   └── layout.tsx
│   │   ├── donation-requests/[id]/     # Private donation request details + Donate modal
│   │   ├── funding/                    # Private funding table + Stripe Give Fund
│   │   ├── dashboard/                  # Private sidebar-driven dashboard
│   │   │   ├── layout.tsx              # Responsive sidebar layout (no top navbar)
│   │   │   ├── page.tsx                # Role-aware Home (/dashboard)
│   │   │   ├── profile/page.tsx        # Profile (/dashboard/profile)
│   │   │   ├── my-donation-requests/   # Donor own requests
│   │   │   ├── create-donation-request/# Create request form
│   │   │   ├── all-users/              # Admin user management
│   │   │   └── all-blood-donation-request/ # Admin & Volunteer request management
│   │   ├── layout.tsx                  # Root layout (fonts, theme, chatbot widget)
│   │   └── globals.css                 # Tailwind / Shadcn UI base styles
│   ├── components/
│   │   ├── ui/                         # Shadcn UI primitives
│   │   ├── layout/                     # Navbar, Footer, DashboardSidebar
│   │   ├── donation/                   # Request tables, status badges, Donate modal
│   │   ├── funding/                    # Funding table & Stripe payment trigger
│   │   └── chatbot/                    # AI Blood Donation Chatbot UI (Challenge)
│   ├── lib/
│   │   ├── api.ts                      # Fetch wrapper attaching Bearer JWT & credentials
│   │   ├── auth-client.ts              # Better Auth client pointing to Express.js backend
│   │   └── geocode.ts                  # Bangladesh district/upazila helpers
│   ├── hooks/                          # Custom React hooks (auth/session, pagination)
│   └── types/                          # Shared TypeScript interfaces
├── public/                             # Static assets (logo, images)
├── .env.example                        # Template for NEXT_PUBLIC_* keys
├── next.config.ts
├── package.json
└── README.md
```

### Key Frontend Folder Responsibilities
- **`src/app/(public)/`**: Publicly accessible routes sharing the top Navbar and Footer.
- **`src/app/(auth)/`**: Login and Registration routes with bidirectional navigation.
- **`src/app/dashboard/`**: Private routes using a responsive sidebar layout, role-gated views, and session-resilient reload handling.
- **`src/components/`**: Reusable Shadcn UI primitives and domain-grouped components (`layout`, `donation`, `funding`, `chatbot`).
- **`src/lib/`**: API client (attaching `Authorization: Bearer <jwt>`), Better Auth client configuration, and Bangladesh geocode utilities.

---

## 3. Express.js Backend Structure (`server/`)

```text
server/
├── src/
│   ├── config/
│   │   ├── env.ts                      # Typed environment variable loader
│   │   ├── db.ts                       # MongoDB connection & collection accessors
│   │   └── auth.ts                     # Better Auth instance (MongoDB Adapter + JWT Plugin)
│   ├── shared/
│   │   ├── middlewares/
│   │   │   ├── verifyJWT.ts            # Verifies Bearer JWT against Better Auth JWKS
│   │   │   ├── requireRole.ts          # RBAC middleware (admin, volunteer, donor)
│   │   │   ├── requireActiveStatus.ts  # Blocks 'blocked' users from restricted actions
│   │   │   └── errorHandler.ts         # Centralized Express error handler
│   │   └── utils/                      # Pagination & response formatting helpers
│   ├── modules/
│   │   ├── auth/                       # Better Auth Express handler mount (/api/auth/*)
│   │   ├── users/                      # Profile, Admin user management, Donor search
│   │   │   ├── users.routes.ts
│   │   │   ├── users.controller.ts
│   │   │   └── users.service.ts
│   │   ├── donation-requests/          # CRUD, status transitions, pagination, stats
│   │   │   ├── donation.routes.ts
│   │   │   ├── donation.controller.ts
│   │   │   └── donation.service.ts
│   │   ├── funding/                    # Stripe payment & funding history/totals
│   │   │   ├── funding.routes.ts
│   │   │   ├── funding.controller.ts
│   │   │   └── funding.service.ts
│   │   └── chatbot/                    # AI Blood Donation Chatbot endpoint (Challenge)
│   │       ├── chatbot.routes.ts
│   │       ├── chatbot.controller.ts
│   │       └── chatbot.service.ts
│   ├── app.ts                          # Express app setup (CORS, JSON parser, routes)
│   └── server.ts                       # Server entry point (DB connect + listen)
├── .env.example                        # Template for MONGODB_URI, STRIPE_SECRET_KEY, etc.
├── tsconfig.json
├── package.json
└── README.md
```

### Key Backend Folder Responsibilities
- **`src/config/`**: Environment validation, MongoDB connection, and Better Auth initialization (with MongoDB Adapter and JWT Plugin).
- **`src/shared/middlewares/`**: Cross-cutting security middlewares (`verifyJWT`, `requireRole`, `requireActiveStatus`) and unified error handling.
- **`src/modules/`**: Feature-isolated modules (`auth`, `users`, `donation-requests`, `funding`, `chatbot`) following the `routes -> controller -> service` pattern.

---

## 4. Shared Documentation & Project-Level Configuration

- **`docs/requirements/`**: Phase 1 requirement specifications (locked for reference).
- **`docs/architecture/`**: Phase 2 architecture decisions and project structure plans.
- **`.env.example` (in both `client/` and `server/`)**: Documents required environment variables without exposing secrets.
- **`README.md` (in both `client/` and `server/`)**: Required by the assignment (project name, purpose, live URL, key features, and npm packages used).

---

## 5. Open Questions

1. **Edit Donation Request Route:** Confirm the exact frontend route path for editing a donation request (e.g., `/dashboard/my-donation-requests/[id]/edit` vs. `/dashboard/edit-donation-request/[id]`).
2. **Bangladesh Geocode Data Placement:** Confirm whether the district/upazila JSON from `nuhil/bangladesh-geocode` will be bundled statically in `client/src/lib/` or served from `server/`.
