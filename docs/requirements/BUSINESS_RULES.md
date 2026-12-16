# Business Rules — RedLink

This document defines the domain and operational business rules for **RedLink** strictly derived from `Assignment-10_CAT_0002`.

---

## 1. User Registration Rules

1. **Default Role Assignment:** Every newly registered user is automatically assigned the role `"donor"` (or `"user"`).
2. **Default Status Assignment:** Every newly registered user is automatically assigned the status `"active"`.
3. **Required Registration Fields:** Registration requires `email`, `name`, `avatar` (uploaded via ImageBB), `blood group` (`A+`, `A-`, `B+`, `B-`, `AB+`, `AB-`, `O+`, `O-`), `district`, `upazila`, `password`, and `confirm_password`.
4. **No Verification Gates:** Email verification, forgot/reset password, and social login must **not** be enforced on registration or login.
5. **Initial Admin Creation:** Admin accounts cannot be created through the public registration form; an existing user must be promoted to `admin` by editing the database directly (or promoted later by an existing Admin).

---

## 2. User Status Rules

1. **Valid Statuses:** User account status must be either `"active"` or `"blocked"`.
2. **Blocking a User:** Only an **Admin** can block an `active` user, changing their status to `"blocked"`.
3. **Unblocking a User:** Only an **Admin** can unblock a `blocked` user, restoring their status to `"active"`.
4. **Blocked User Restriction:** A `blocked` user is **not** permitted to create any blood donation request. Only `active` users can create donation requests.

---

## 3. Donation Request Lifecycle

1. **Valid Statuses:** Every blood donation request must have one of four statuses:
   - `pending`
   - `inprogress`
   - `done`
   - `canceled`
2. **Initial Status:** When a donation request is created, its status is automatically set to `pending` on the backend/form submission; no status input field is exposed in the creation form.
3. **Public Visibility:** The public Blood Donation Requests page displays **only** requests with status `pending`.
4. **State Transitions:**
   - `pending` -> `inprogress`: Triggered when an authenticated user confirms donation on the private Blood Donation Request Details page.
   - `inprogress` -> `done`: Triggered via the **Done** button (available only when status is `inprogress`).
   - `inprogress` -> `canceled`: Triggered via the **Cancel** button (available only when status is `inprogress`).
5. **Terminal State UI Behavior:** Once a request status becomes `done` or `canceled`, both the **Done** and **Cancel** action buttons are hidden.
6. **Donor Information Visibility:** Donor information (`name`, `email`) is attached to and displayed on the donation request when its status is `inprogress`.

---

## 4. Donation Confirmation Rules

1. **Authentication Required:** Viewing the Blood Donation Request Details page and confirming a donation require an authenticated user; unauthenticated users clicking **View** are redirected to the Login page.
2. **Read-Only Donor Identity:** In the Donate confirmation modal, `donor name` and `donor email` are pre-filled from the logged-in user and must be **read-only**.
3. **Atomic Status Update:** Clicking **Confirm** in the Donate modal transitions the request status from `pending` to `inprogress` and records the donor's name and email.

---

## 5. Request Ownership & Profile Rules

1. **Donor Request Ownership:** Donors can view (up to 3 recent on `/dashboard`, all on `/dashboard/my-donation-requests`), edit, delete (with confirmation modal), and update (`inprogress` -> `done`/`canceled`) **only** the donation requests they created themselves.
2. **Read-Only Requester Identity:** On `/dashboard/create-donation-request`, `requester name` and `requester email` are pre-filled from the logged-in user and must be **read-only**.
3. **Profile Email Immutability:** On `/dashboard/profile`, the form starts in read-only mode, switches to editable mode on clicking **Edit**, and returns to read-only mode on clicking **Save**. The user's `email` must **never** be editable, even in edit mode.
4. **Empty Recent Requests Rule:** On the Donor Dashboard Home (`/dashboard`), if the donor has created 0 donation requests, the recent donation requests section must be hidden.

---

## 6. Volunteer Restrictions

1. **Shared Dashboard Home:** Volunteers see the same Dashboard Home (`/dashboard`) statistics cards as Admins (Total Users, Total Funding [Challenge], Total Blood Donation Requests).
2. **Restricted Request Management:** On `/dashboard/all-blood-donation-request`, Volunteers are strictly limited to:
   - Viewing and filtering all blood donation requests.
   - Updating the donation status only.
3. **Prohibited Actions:** Volunteers are strictly prohibited from editing donation request details, deleting donation requests, or accessing `/dashboard/all-users`.

---

## 7. Admin Privileges

1. **Full Request Oversight:** On `/dashboard/all-blood-donation-request`, Admins have full privileges across **all users'** donation requests (view, filter, paginate, edit, delete, and status updates).
2. **User Moderation & Promotion:** On `/dashboard/all-users`, Admins can filter users by `active`/`blocked`, block `active` users, unblock `blocked` users, promote `donor` -> `volunteer`, and promote `donor` or `volunteer` -> `admin`.

---

## 8. Funding Rules

1. **Private Access:** The Funding page and **Give Fund** action are restricted to authenticated users.
2. **Transparency Table:** All completed user fundings are displayed in a tabular format showing the donor's `name`, `fund amount`, and `funding date`.
3. **Payment Processing:** Funding contributions are processed through **Stripe**.
4. **Total Funding Aggregation (Challenge):** The sum of all recorded funds is displayed on the Admin and Volunteer dashboard home pages.

---

## 9. Open Questions

1. **Self-Donation Prevention**: Can the requester who created a `pending` donation request click **Donate** on their own request, or should self-donation be blocked?
2. **Editing/Deleting Non-Pending Requests**: Can a Donor (or Admin) edit or delete a donation request after its status has changed to `inprogress`, `done`, or `canceled`, or only while `pending`?
3. **Volunteer Status Transitions**: On `/dashboard/all-blood-donation-request`, which specific status transitions is a Volunteer allowed to perform (e.g., only `inprogress` -> `done`/`canceled`, or any status transition)?
4. **Duplicate Funding / Failed Stripe Payments**: Only confirmed/succeeded Stripe payments should be recorded in the Funding table; the exact webhook vs. payment-intent verification flow will be specified in Phase 2.
