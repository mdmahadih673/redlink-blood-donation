# Dashboard Design — RedLink

> **Phase 3:** UI/UX Planning & Design  
> **Scope:** Private Dashboard (`/dashboard/*`) for Donor, Volunteer, and Admin  
> **Inputs:** `docs/requirements/FUNCTIONAL_REQUIREMENTS.md`, `USER_ROLES.md`, `RBAC_DESIGN.md`

---

## 1. Shared Dashboard Layout

- **Structure:** Full-width **sidebar** layout (no top navbar). Sidebar contains brand logo, role-filtered navigation links, and a bottom user profile/logout summary.
- **Navigation Links by Role:**
  - **All Roles:** `Dashboard Home` (`/dashboard`), `Profile` (`/dashboard/profile`), `Back to Home` (`/`).
  - **Donor:** `My Donation Requests` (`/dashboard/my-donation-requests`), `Create Donation Request` (`/dashboard/create-donation-request`).
  - **Admin:** `All Users` (`/dashboard/all-users`), `All Blood Donation Requests` (`/dashboard/all-blood-donation-request`).
  - **Volunteer:** `All Blood Donation Requests` (`/dashboard/all-blood-donation-request`).

---

## 2. Profile Page (`/dashboard/profile`) — All Roles

- **Layout:** Single-column form card displaying `avatar`, `name`, `email`, `bloodGroup`, `district`, and `upazila`.
- **Edit/Save Behavior:**
  - *Initial State:* All inputs disabled/read-only; **Edit** button at top-right.
  - *Edit State:* Clicking **Edit** enables editable fields and swaps **Edit** for **Save** (and optional Cancel). **`email` remains read-only** at all times.
  - *Post-Save:* Persists to MongoDB and returns form to initial read-only state with **Edit** button restored.

---

## 3. Donor Dashboard

### 3.1 Dashboard Home (`/dashboard`)
- Welcome banner with logged-in donor's name.
- **Recent Donation Requests Table:** Displays up to **3 most recent** own requests. **Hidden completely if 0 requests exist.**
- **Columns:** `Recipient Name`, `Location` (district, upazila), `Date`, `Time`, `Blood Group`, `Status` badge, `Donor Info` (`name`, `email` shown only when `inprogress`), and `Actions`.
- **Row Actions:**
  - `Done` & `Cancel` buttons: Visible **only** when status is `inprogress`; hidden once `done` or `canceled`.
  - `Edit` button: Navigates to edit page with **Update Donation Request** button.
  - `Delete` button: Opens confirmation dialog before deleting.
  - `View` button: Navigates to `/donation-requests/[id]`.
- Below table: **"View My All Request"** button -> `/dashboard/my-donation-requests`.

### 3.2 My Donation Requests (`/dashboard/my-donation-requests`)
- Same table columns and row actions as Dashboard Home.
- **Filter:** Status dropdown (`All`, `pending`, `inprogress`, `done`, `canceled`).
- **Pagination (Challenge):** Page controls below the table.
- **Empty State:** Clear message with a CTA to create a donation request.

### 3.3 Create Donation Request (`/dashboard/create-donation-request`)
- Form fields: `requesterName` (read-only), `requesterEmail` (read-only), `recipientName`, `recipientDistrict`, `recipientUpazila`, `hospitalName`, `fullAddress`, `bloodGroup`, `donationDate`, `donationTime`, `requestMessage`, and **Request** submit button.
- `blocked` users see a clear restriction banner and cannot submit.

---

## 4. Admin & Volunteer Dashboards

### 4.1 Dashboard Home (`/dashboard`) — Admin & Volunteer
- Welcome banner + **3 Featured Statistics Cards** (icon, count, title):
  1. **Total Users (Donors)**
  2. **Total Funding** *(Challenge)*
  3. **Total Blood Donation Requests**
- *(Optional Task #3 — Admin only):* Daily, weekly, and monthly donation request charts below the stat cards.

### 4.2 All Users (`/dashboard/all-users`) — Admin Only
- **Filter:** Status filter (`All`, `active`, `blocked`) + optional pagination.
- **Table Columns:** `Avatar`, `Email`, `Name`, `Role`, `Status` badge, and `Actions` (three-dot dropdown menu).
- **Dropdown Actions:** `Block` (if `active`), `Unblock` (if `blocked`), `Make Volunteer` (if `donor`), `Make Admin` (if `donor` or `volunteer`).

### 4.3 All Blood Donation Requests (`/dashboard/all-blood-donation-request`)
- **Admin:** Full table with status filter, pagination (Challenge), and all row actions (`View`, `Edit`, `Delete` with confirmation dialog, `Done`/`Cancel` status updates).
- **Volunteer:** Same table and status filter, but **restricted** to viewing/filtering and updating donation status **only** (`Edit` and `Delete` actions are hidden/disabled).
