# Functional Requirements — RedLink

This document specifies all functional requirements for **RedLink** based strictly on `Assignment-10_CAT_0002`. Requirements are categorized into **Mandatory**, **Challenge**, and **Optional** tiers.

---

## 1. Authentication Requirements (Mandatory)

### 1.1 User Registration (Public)
- Provide a public registration page accessible from the banner ("Join as a donor") and the login page.
- Assign default role `"donor"` (or `"user"`) and default status `"active"` upon registration.
- Do **not** enforce email verification, forgot/reset password, or social login.
- **Required Input Fields:**
  - `email`
  - `name`
  - `avatar` (uploaded via ImageBB)
  - `blood group` (selector: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`)
  - `district` (selector populated from Bangladesh geocode data)
  - `upazila` (selector populated from Bangladesh geocode data)
  - `password`
  - `confirm_password`

### 1.2 User Login (Public)
- Provide a public login page accepting `email` and `password`.
- Provide navigation links between the login page and registration page.
- Persist authenticated session across browser reloads on private routes (must not redirect logged-in users to login on reload).

---

## 2. User Management (Mandatory)

### 2.1 Profile Management (`/dashboard/profile`) — All Roles
- Accessible to authenticated **Admin**, **Donor**, and **Volunteer** users.
- Displays `name`, `email`, `avatar`, `address` (`district`, `upazila`), and `blood group` in a form.
- **Edit/Save State Behavior:**
  - Initially, all form fields are non-editable and an **Edit** button is shown at the top.
  - Clicking **Edit** makes editable fields modifiable and replaces/shows a **Save** button.
  - Clicking **Save** persists changes to MongoDB and returns the form to its non-editable state with the **Edit** button restored.
  - The `email` field must remain **non-editable** at all times, even in edit mode.

### 2.2 Admin User Management (`/dashboard/all-users`) — Admin Only
- Display all registered users in a tabular format.
- Support filtering by user status: `active`, `blocked`.
- Support optional pagination on the users table.
- **Table Row Columns:**
  - User avatar
  - User email
  - User name
  - User role
  - User status
- **Row Actions** (can be grouped in a three-dot dropdown menu):
  - **Block**: Shown when status is `active`; changes status to `blocked`.
  - **Unblock**: Shown when status is `blocked`; changes status to `active`.
  - **Make Volunteer**: Promotes a `donor` user to `volunteer`.
  - **Make Admin**: Promotes a `donor` or `volunteer` user to `admin`.

---

## 3. Donation Request Management (Mandatory & Challenge)

### 3.1 Create Donation Request (`/dashboard/create-donation-request`) — Mandatory
- Accessible only to `active` users (`blocked` users cannot create donation requests).
- **Form Fields:**
  - `requester name` (read-only, pre-filled from logged-in user)
  - `requester email` (read-only, pre-filled from logged-in user)
  - `recipient name`
  - `recipient district` (select)
  - `recipient upazila` (select)
  - `hospital name` (e.g., Dhaka Medical College Hospital)
  - `full address line` (e.g., Zahir Raihan Rd, Dhaka)
  - `blood group` (selector: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`)
  - `donation date`
  - `donation time`
  - `request message` (detailed explanation of why blood is needed)
- `donation status` is **not** shown in the form; it defaults to `pending` on creation.
- Submitting via the **Request** button saves the donation request to MongoDB.

### 3.2 Donor Dashboard Home (`/dashboard`) — Mandatory
- Displays a welcome message with the logged-in donor's name.
- Displays up to **3 most recent** donation requests created by the donor in tabular format.
- If the donor has created 0 requests, the recent requests section is hidden.
- Displays a **"View My All Request"** button below the table navigating to `/dashboard/my-donation-requests`.

### 3.3 My Donation Requests (`/dashboard/my-donation-requests`) — Mandatory + Challenge
- Displays all donation requests created by the logged-in donor in tabular format.
- **Filtering (Mandatory):** Filter requests by status (`pending`, `inprogress`, `done`, `canceled`).
- **Pagination (Challenge):** Paginate the table (if unimplemented, display all rows in a single table).
- **Table Columns & Actions (shared with Dashboard Home recent requests):**
  - `recipient name`
  - `recipient location` (district and upazila only)
  - `donation date`
  - `donation time`
  - `blood group`
  - `donation status` (`pending`, `inprogress`, `done`, `canceled`)
  - `donor information` (`name`, `email` — displayed when status is `inprogress`)
  - **Done** and **Cancel** buttons: Visible **only** when status is `inprogress`; clicking updates status to `done` or `canceled` and hides both buttons.
  - **Edit** button: Navigates to an edit page with an **Update Donation Request** button.
  - **Delete** button: Opens a confirmation modal; confirming deletes the request.
  - **View** button: Navigates to the Donation Request Details page.

### 3.4 Public Blood Donation Requests — Mandatory
- Publicly accessible page listing **only** `pending` donation requests (card or tabular view).
- Each item displays: `recipient name`, `location`, `blood group`, `date`, `time`, and a **View** button.
- Clicking **View** navigates to the private Donation Request Details page (redirects unauthenticated users to Login).

### 3.5 Blood Donation Request Details (Private) — Mandatory
- Displays all fields provided during creation of the donation request.
- Includes a **Donate** button below the details.
- Clicking **Donate** opens a modal containing:
  - `donor name` (read-only, logged-in user's name)
  - `donor email` (read-only, logged-in user's email)
  - **Confirm** button
- Confirming changes the donation status from `pending` to `inprogress` and records the donor's information.

---

## 4. Donor Search (Challenge & Optional)

### 4.1 Public Donor Search Page — Challenge
- Publicly accessible search page containing a form with:
  - `blood group` (selector: `A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`)
  - `district` (select)
  - `upazila` (select)
  - **Search** button
- By default (before searching), no donor data is displayed.
- Clicking **Search** displays matching donors below the form.

### 4.2 Download Search Results as PDF — Optional
- Allow users to download the displayed donor search results as a PDF generated from HTML.

---

## 5. Admin Dashboard (Mandatory & Challenge & Optional)

### 5.1 Admin Dashboard Home (`/dashboard`) — Mandatory + Challenge + Optional
- Displays the standard welcome section.
- Displays **3 featured statistics cards** (each with icon, count, and title):
  1. **Total Users (Donors)** — Mandatory
  2. **Total Funding** — Challenge
  3. **Total Blood Donation Requests** — Mandatory
- **Optional:** Charts showing daily, weekly, and monthly donation requests.

### 5.2 All Blood Donation Requests (`/dashboard/all-blood-donation-request`) — Mandatory
- Displays all donation requests across all users in tabular format.
- Provides the same filtering, pagination (Challenge), viewing, editing, deleting, and status-updating capabilities as the Donor's My Donation Requests page.

---

## 6. Volunteer Dashboard (Mandatory & Challenge)

### 6.1 Volunteer Dashboard Home (`/dashboard`) — Mandatory + Challenge
- Displays the same welcome section and 3 statistics cards as the Admin Dashboard Home (including Total Funding as part of the Challenge requirement).

### 6.2 All Blood Donation Requests (`/dashboard/all-blood-donation-request`) — Mandatory
- Displays all donation requests across all users with status filtering.
- Volunteers are permitted **only** to:
  1. View and filter all blood donation requests.
  2. Update the donation status.
- All other actions (editing request details, deleting requests, etc.) are restricted.

---

## 7. Funding Management (Mandatory & Challenge)

### 7.1 Funding Page (Private) — Mandatory
- Accessible to authenticated users (linked in the post-login Navbar).
- Displays all user funding contributions in tabular format:
  - Name of the user who gave the fund
  - Fund amount
  - Funding date
- Includes a **Give Fund** button at the top of the page.
- Clicking **Give Fund** initiates a **Stripe** payment flow to donate money to the organization.

### 7.2 Total Funding Statistic — Challenge
- Aggregate and display total funds collected on the Admin and Volunteer dashboard home pages.

---

## 8. AI-Powered Blood Donation Chatbot (Challenge)

- Provide an AI-powered chatbot allowing users to ask questions about blood donation.
- Covered topics: donor eligibility, preparation, the donation process, and aftercare.
- Responses must be relevant, easy to understand, and explicitly clarify that users should consult a healthcare professional for personal medical advice.

---

## 9. Public Website & UI Navigation (Mandatory & Optional)

### 9.1 Home Page (`/`) — Mandatory
- **Navbar:**
  - *Before login:* Logo, Donation Requests link, Login link.
  - *After login:* Logo, Donation Requests link, Funding link, User Avatar with dropdown (Dashboard, Logout).
- **Banner:** Heading with **"Join as a donor"** button (navigates to registration) and **"Search Donors"** button (navigates to search page).
- **Featured Section:** Custom section relevant to blood donation.
- **Contact Us Section:** Contact form and contact number.
- **Footer:** Theme-relevant footer with useful links and the updated **X** logo (not the old Twitter bird).

### 9.2 Animations — Optional
- Add UI animations using Framer Motion or AOS.

---

## 10. Open Questions

1. **Public Route URLs**: The assignment specifies exact routes for `/`, `/dashboard`, `/dashboard/profile`, `/dashboard/my-donation-requests`, `/dashboard/create-donation-request`, `/dashboard/all-users`, and `/dashboard/all-blood-donation-request`, but does not specify exact URL paths for Registration, Login, Public Donation Requests, Donation Request Details, Search, or Funding. What exact route paths should be standardized?
2. **Edit Donation Request Route**: Section 4.1 states clicking Edit redirects to an edit page, without specifying the URL pattern (e.g., `/dashboard/edit-donation-request/[id]`).
3. **Contact Form Handling**: Should the Contact Us form on `/` persist messages to MongoDB, trigger an email, or show a client-side confirmation?
4. **Funding Currency & Amounts**: Which currency (e.g., USD, BDT) and minimum/preset amounts should Stripe Checkout/Elements enforce?
5. **AI Chatbot Placement & Provider**: Should the AI chatbot be a global floating widget or a dedicated route, and which LLM API provider should power it?
6. **Volunteer & Admin Request Creation**: Can Volunteers or Admins also access `/dashboard/create-donation-request`, or is it exclusive to Donors?
