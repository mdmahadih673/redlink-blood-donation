# User Roles & Permissions — RedLink

This document defines all user roles, their responsibilities, and the Role-Based Access Control (RBAC) matrix for **RedLink** based on `Assignment-10_CAT_0002`.

---

## 1. Role Definitions

### 1.1 Donor (`donor` / `user`)
- **Assignment Method:** Default role assigned automatically upon public registration.
- **Primary Purpose:** Individuals who register to donate blood, create blood donation requests for recipients, and manage their own requests and profile.
- **Core Capabilities:**
  - Register and log in with email and password.
  - View and update own profile (`/dashboard/profile`), excluding email.
  - Create blood donation requests (`/dashboard/create-donation-request`) if account status is `active`.
  - View up to 3 recent own requests on `/dashboard` and all own requests on `/dashboard/my-donation-requests` with status filtering and pagination (Challenge).
  - Edit, delete (with confirmation), or view details of own donation requests.
  - Mark own `inprogress` donation requests as `done` or `canceled`.
  - View public pending requests and donate to another request (changing its status from `pending` to `inprogress`).
  - View the Funding page and contribute funds via Stripe.

### 1.2 Volunteer (`volunteer`)
- **Assignment Method:** Promoted from `donor` by an Admin via `/dashboard/all-users`.
- **Primary Purpose:** Trusted community helpers who assist Admins in monitoring and updating the status of blood donation requests across the platform.
- **Core Capabilities:**
  - View and update own profile (`/dashboard/profile`), excluding email.
  - Access the shared Admin/Volunteer Dashboard Home (`/dashboard`) displaying platform statistics (Total Users, Total Funding [Challenge], Total Blood Donation Requests).
  - Access `/dashboard/all-blood-donation-request` to **view and filter** all users' blood donation requests and **update donation status only**.
  - Strictly **restricted** from editing request details, deleting requests, or managing users.

### 1.3 Admin (`admin`)
- **Assignment Method:** Initially assigned by editing a user record directly in the MongoDB database; subsequently, an Admin can promote a `donor` or `volunteer` to `admin` via `/dashboard/all-users`.
- **Primary Purpose:** Full platform administration, user moderation, role assignment, and oversight of all blood donation requests.
- **Core Capabilities:**
  - Full access to all Donor capabilities (profile management, viewing/responding to requests, funding).
  - Access Admin Dashboard Home (`/dashboard`) with platform statistics (Total Users, Total Funding [Challenge], Total Blood Donation Requests) and optional analytics charts.
  - Access `/dashboard/all-users` to view all users, filter by `active`/`blocked`, block/unblock users, make a donor a volunteer, and make a donor or volunteer an admin.
  - Access `/dashboard/all-blood-donation-request` with full privileges over all users' donation requests (view, filter, paginate, edit, delete, update status).

---

## 2. Role-Based Access Control (RBAC) Matrix

| Feature / Action | Public (Unauthenticated) | Donor (`active`) | Donor (`blocked`) | Volunteer | Admin |
| :--- | :---: | :---: | :---: | :---: | :---: |
| View Home (`/`), Search Donors (Challenge), AI Chatbot (Challenge) | Yes | Yes | Yes | Yes | Yes |
| View Public Pending Donation Requests | Yes | Yes | Yes | Yes | Yes |
| Register / Login | Yes | N/A | N/A | N/A | N/A |
| View Donation Request Details (Private) | No (Redirect to Login) | Yes | Yes* | Yes | Yes |
| Donate to a `pending` Request (`pending` -> `inprogress`) | No | Yes | Yes* | Yes | Yes |
| View Funding Page & Give Fund (Stripe) | No | Yes | Yes* | Yes | Yes |
| View & Edit Own Profile (`/dashboard/profile`, email read-only) | No | Yes | Yes* | Yes | Yes |
| Create Donation Request (`/dashboard/create-donation-request`) | No | Yes | **No** | *See Open Q1* | *See Open Q1* |
| View Own Recent (3) & All Own Requests (`/dashboard`, `/dashboard/my-donation-requests`) | No | Yes | Yes | *See Open Q1* | *See Open Q1* |
| Edit / Delete Own Donation Request | No | Yes | Yes* | No (on All Requests) | Yes |
| Update Own `inprogress` Request to `done` / `canceled` | No | Yes | Yes* | *See Open Q1* | Yes |
| View Admin/Volunteer Dashboard Stats (`/dashboard`) | No | No | No | Yes | Yes |
| View & Filter All Donation Requests (`/dashboard/all-blood-donation-request`) | No | No | No | Yes | Yes |
| Update Donation Status on Any Request | No | No | No | **Yes** | Yes |
| Edit / Delete Any User's Donation Request | No | No | No | **No** | Yes |
| View All Users (`/dashboard/all-users`) & Filter (`active`/`blocked`) | No | No | No | No | Yes |
| Block / Unblock Users | No | No | No | No | Yes |
| Promote User (`Make Volunteer`, `Make Admin`) | No | No | No | No | Yes |

*\*Subject to Open Question #2 regarding blocked user restrictions beyond request creation.*

---

## 3. Open Questions

1. **Volunteer & Admin Personal Requests**: Section 2.1 states Volunteers "Can create and manage donation requests", while Section 4.3 restricts Volunteers on `/dashboard/all-blood-donation-request` to viewing/filtering and updating status only. Clarify whether Volunteers and Admins should also have access to `/dashboard/create-donation-request` and `/dashboard/my-donation-requests` for their own personal requests.
2. **Blocked User Scope**: Section 4.1 explicitly states a `blocked` user cannot create any donation request. Clarify whether a `blocked` user is still allowed to log in, view `/dashboard/profile`, donate to others' pending requests, or access the Funding page, or if `blocked` should restrict those actions as well.
3. **Admin Self-Modification**: On `/dashboard/all-users`, should an Admin be prevented from blocking or demoting their own currently logged-in Admin account?
