# Component Inventory — RedLink

> **Phase 3:** UI/UX Planning & Design  
> **UI Library:** Shadcn UI (`client/src/components/`)

---

## 1. Shared UI Primitives (`components/ui/`)
Standard Shadcn UI primitives: `Button`, `Input`, `Label`, `Select`, `Card`, `Table`, `Badge`, `Dialog`, `AlertDialog`, `DropdownMenu`, `Sheet`, `Avatar`, `Skeleton`.

---

## 2. Shared Layout Components (`components/layout/`)

| Component | Responsibility | Used In |
| :--- | :--- | :--- |
| `Navbar` | Auth-aware public navigation + avatar dropdown (`Dashboard`, `Logout`) + mobile `Sheet` | Public & Private non-dashboard pages |
| `Footer` | Brand info, useful links, and updated **X** social icon | Public pages |
| `DashboardSidebar` | Role-filtered sidebar navigation + mobile drawer + user summary | `/dashboard/*` |

---

## 3. Shared Domain Components

| Component | Responsibility | Used In |
| :--- | :--- | :--- |
| `StatusBadge` | Semantic pill badge for `pending`, `inprogress`, `done`, `canceled`, `active`, `blocked` | Public Requests, Dashboard Tables, Details |
| `LocationSelect` | Cascading Bangladesh `district` & `upazila` selectors | Register, Profile, Create/Edit Request, Search |
| `PaginationControls` | Page navigation for paginated tables *(Challenge)* | My Requests, All Requests, All Users |
| `DonationRequestTable` | Reusable tabular view with role-aware action buttons & delete confirmation `AlertDialog` | Donor Home, My Requests, All Requests |
| `ChatbotWidget` | Floating AI Blood Donation Chatbot drawer with medical disclaimer *(Challenge)* | Root Layout |

---

## 4. Page-Specific Components

- **`DonateModal`** (`/donation-requests/[id]`): Modal with read-only `donorName` / `donorEmail` and **Confirm** button.
- **`DonorSearchForm` & `DonorCard`** (`/search`): Blood group/location search form and result cards *(Challenge)* + optional PDF export button.
- **`FundingModal` & `FundingTable`** (`/funding`): Stripe Elements payment modal and tabular funding history.
- **`AdminStatCards`** (`/dashboard`): 3-card statistics grid (Total Users, Total Funding [Challenge], Total Requests) + optional analytics charts.
- **`UserManagementTable`** (`/dashboard/all-users`): Users table with `active`/`blocked` filter and three-dot action dropdown.

---

## 5. Open Questions (Design)

1. **Public Donation Requests View:** Section 6 of the assignment allows either a **card** or **tabular** view; confirm card grid as the primary layout for `/donation-requests`.
2. **Analytics Chart Library (Optional Task #3):** If implemented, confirm chart library choice (e.g., `recharts` via Shadcn Charts).
