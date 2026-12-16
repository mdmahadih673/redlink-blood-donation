# Public & Auth Pages Design — RedLink

> **Phase 3:** UI/UX Planning & Design  
> **Scope:** Public Website, Auth Pages, Donation Details, and Funding Page  
> **Inputs:** `docs/requirements/FUNCTIONAL_REQUIREMENTS.md` & `DESIGN_SYSTEM.md`

---

## 1. Shared Public Chrome

- **Navbar:**
  - *Logged Out:* Brand Logo (`RedLink`), `Donation Requests` link, `Login` button.
  - *Logged In:* Brand Logo (`RedLink`), `Donation Requests` link, `Funding` link, User Avatar with dropdown (`Dashboard`, `Logout`).
- **Footer:** Theme-relevant 3-column layout with brand summary, useful links, and social links featuring the **updated X logo**.
- **AI Chatbot (Challenge):** Floating bottom-right trigger button opening a clean chat drawer/popover for blood donation Q&A (eligibility, preparation, process, aftercare) with a persistent medical-advice disclaimer.

---

## 2. Home Page (`/`)

1. **Banner:** High-contrast hero with headline (*"Connecting Lives, Saving Lives."*), supporting copy, **"Join as a donor"** primary CTA (links to Registration), and **"Search Donors"** secondary CTA (links to Search page).
2. **Featured Section:** Equal-height, equal-width 3-card grid highlighting RedLink's core pillars (e.g., *Verified Donors*, *Real-Time Requests*, *Community Funding*).
3. **Contact Us Section:** Two-column layout—contact number & support hours on the left; Contact Us form (`name`, `email`, `message`, `Send` button) on the right (stateless MVP submission with toast confirmation).

---

## 3. Public Donation Requests (`/donation-requests`)

- Displays **only `pending`** donation requests in a responsive card grid (or table) with equal-height cards.
- **Card Fields:** `recipient name`, `location` (district, upazila), `blood group` badge, `date`, `time`, and **View** button.
- Clicking **View** navigates to `/donation-requests/[id]` (redirects unauthenticated users to `/login`).

---

## 4. Donation Request Details (`/donation-requests/[id]`) — Private

- Displays all creation fields (`requesterName`, `requesterEmail`, `recipientName`, `recipientDistrict`, `recipientUpazila`, `hospitalName`, `fullAddress`, `bloodGroup`, `donationDate`, `donationTime`, `requestMessage`, `status`).
- **Donate Button:** Opens a confirmation modal with read-only `donor name` and `donor email` (from logged-in user) and a **Confirm** button. Confirming transitions status `pending` -> `inprogress`.

---

## 5. Public Donor Search (`/search`) — Challenge

- **Search Form:** Horizontal filter bar with `blood group` selector, `district` selector, `upazila` selector, and **Search** button.
- **Default State:** Empty—no donor data is shown until **Search** is clicked.
- **Results State:** Responsive donor cards below the form. *(Optional: "Download PDF" button to export search results as PDF.)*

---

## 6. Login & Registration (`/login`, `/register`)

- Centered card layout with clean whitespace and bidirectional navigation links (`Don't have an account? Register` / `Already registered? Login`).
- **Registration Form:** `email`, `name`, `avatar` (ImageBB upload with preview), `blood group` selector, `district` & `upazila` selectors (Bangladesh Geocode), `password`, `confirm_password`.
- **Login Form:** `email`, `password`. (No email verification, forgot password, or social login.)

---

## 7. Funding Page (`/funding`) — Private

- **Header:** Page title + **Give Fund** primary button at the top.
- **Table:** Tabular list of all user contributions (`User Name`, `Fund Amount`, `Funding Date`).
- **Give Fund Flow:** Opens **Stripe** payment modal/checkout; on webhook confirmation, the new contribution appears in the table.
