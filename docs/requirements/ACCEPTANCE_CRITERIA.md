# Acceptance Criteria — RedLink

This document defines verifiable acceptance criteria for **RedLink** based strictly on `Assignment-10_CAT_0002`. Criteria are grouped by functional area and explicitly distinguish **Mandatory**, **Challenge**, and **Optional** items.

---

## 1. Feature Completion Criteria

### 1.1 Mandatory Features
- [ ] **Public Home Page (`/`)**: Navbar adapts to auth state; Banner has "Join as a donor" and "Search Donors" CTAs; Featured section, Contact Us section (form + number), and Footer (with X logo) are present and responsive.
- [ ] **Public Blood Donation Requests**: Displays only `pending` requests with recipient name, location, blood group, date, time, and a **View** button.
- [ ] **Private Donation Request Details**: Displays all request fields; **Donate** button opens modal with read-only donor name/email; **Confirm** changes status from `pending` to `inprogress`.
- [ ] **Dashboard Layout**: Uses a responsive **sidebar** (not top navbar), full-width layout, consistent theme, and user profile section.
- [ ] **Profile Page (`/dashboard/profile`)**: Accessible to all roles; starts non-editable; **Edit** enables editing (except `email`); **Save** persists to MongoDB and restores non-editable state.
- [ ] **Donor Dashboard (`/dashboard`, `/dashboard/my-donation-requests`, `/dashboard/create-donation-request`)**:
  - [ ] `/dashboard` shows welcome message, up to 3 recent own requests (hidden if 0), and "View My All Request" button.
  - [ ] `/dashboard/my-donation-requests` lists all own requests with status filtering (`pending`, `inprogress`, `done`, `canceled`).
  - [ ] `Done` and `Cancel` buttons appear only when status is `inprogress` and update status accordingly; donor info (`name`, `email`) displays when `inprogress`.
  - [ ] Edit redirects to edit page with update button; Delete prompts confirmation modal before deleting; View opens details page.
  - [ ] `/dashboard/create-donation-request` creates requests with `pending` default status; `blocked` users cannot create requests.
- [ ] **Admin Dashboard (`/dashboard`, `/dashboard/all-users`, `/dashboard/all-blood-donation-request`)**:
  - [ ] `/dashboard` shows welcome section and statistics cards (Total Users, Total Blood Donation Requests).
  - [ ] `/dashboard/all-users` lists all users with `active`/`blocked` filtering and working Block, Unblock, Make Volunteer, and Make Admin actions.
  - [ ] `/dashboard/all-blood-donation-request` allows full management of all users' donation requests.
- [ ] **Volunteer Dashboard (`/dashboard`, `/dashboard/all-blood-donation-request`)**:
  - [ ] `/dashboard` matches Admin Dashboard Home.
  - [ ] `/dashboard/all-blood-donation-request` allows viewing/filtering all requests and updating donation status **only**; edit/delete actions are disabled/restricted.
- [ ] **Funding Page (Private)**: Displays funding table (user name, amount, date) and a **Give Fund** button integrated with **Stripe**.

### 1.2 Challenge Features
- [ ] **Pagination**: Implemented on `/dashboard/my-donation-requests` and `/dashboard/all-blood-donation-request` (and optionally `/dashboard/all-users`).
- [ ] **Total Funding Card**: Total funds collected is calculated and displayed on Admin and Volunteer `/dashboard`.
- [ ] **Public Donor Search Page**: Form with blood group, district, upazila, and Search button; empty by default; displays matching donors on submit.
- [ ] **JWT Protection**: Private Express.js APIs verify JWT tokens and reject unauthorized requests.
- [ ] **AI-Powered Blood Donation Chatbot**: Answers questions on eligibility, preparation, donation process, and aftercare, and includes a disclaimer to consult a healthcare professional for personal medical advice.

### 1.3 Optional Features
- [ ] **Animations**: Website animations implemented with Framer Motion or AOS.
- [ ] **PDF Export**: Download donor search results as a PDF from the Search page.
- [ ] **Analytics Charts**: Daily, weekly, and monthly donation request charts on the Admin dashboard home page.

---

## 2. Authentication Criteria

- [ ] Registration creates a user with role `donor` (or `user`) and status `active`, uploading the avatar to **ImageBB** and using Bangladesh geocode data for district/upazila.
- [ ] Email verification, forgot/reset password, and social login are **not** enforced.
- [ ] Users can log in with email and password via **Better Auth** (MongoDB Adapter) and navigate seamlessly between Login and Registration pages.
- [ ] Reloading any private route while logged in preserves the session and does **not** redirect to the Login page.
- [ ] Unauthenticated users clicking **View** on a public donation request or accessing private routes are redirected to the Login page.

---

## 3. Authorization Criteria

- [ ] **JWT Verification (Challenge):** Express.js private endpoints reject requests missing a valid JWT with `401 Unauthorized`.
- [ ] **RBAC Enforcement:**
  - [ ] Donors cannot access `/dashboard/all-users` or `/dashboard/all-blood-donation-request` and cannot edit/delete other users' requests.
  - [ ] Volunteers cannot access `/dashboard/all-users` and cannot edit or delete requests on `/dashboard/all-blood-donation-request`.
  - [ ] Admins can access all user management and all donation request management endpoints.
  - [ ] `blocked` users are rejected when attempting to create a donation request (both UI and API).

---

## 4. Donation Workflow Criteria

- [ ] Newly created donation requests always start with status `pending`.
- [ ] Only `pending` requests appear on the public Blood Donation Requests page.
- [ ] Confirming donation on the Details page sets status to `inprogress` and stores the donor's `name` and `email`.
- [ ] `inprogress` requests can be transitioned to `done` or `canceled`, after which `Done` and `Cancel` buttons are hidden.

---

## 5. Deployment Criteria

- [ ] Frontend Live Site Link loads cleanly with no errors on the landing page.
- [ ] Production Express.js server operates without **CORS**, **404**, or **504** errors.
- [ ] Reloading the browser on **any** client-side route (public or private) throws no 404 or runtime errors.
- [ ] All frontend configuration keys and MongoDB/Stripe/JWT credentials are secured via environment variables.
- [ ] UI is responsive on mobile, tablet, and desktop with consistent contrast, alignment, and spacing.

---

## 6. Assignment Submission Criteria

- [ ] **Git Commits:** At least **20 meaningful commits** on the client repository and **12 meaningful commits** on the server repository with descriptive messages.
- [ ] **README.md:** Present with project name (**RedLink**), purpose, live URL, key features, and list of npm packages used.
- [ ] **Originality:** Project design and implementation are original (no similarity to module/conceptual/assignment templates).
- [ ] **Submission Deliverables Ready:**
  1. Admin email
  2. Admin password
  3. Front-end Live Site Link
  4. Client-Side GitHub Repository Link
  5. Server-Side GitHub Repository Link

---

## 7. Open Questions

1. **Test Coverage / Verification Method**: Are automated unit/integration tests required for submission, or is manual end-to-end verification against the live deployment sufficient?
2. **Admin Seed Credentials**: Confirm whether the test Admin account will be seeded in MongoDB prior to submission so the submitted Admin email and password work immediately for examiners.
