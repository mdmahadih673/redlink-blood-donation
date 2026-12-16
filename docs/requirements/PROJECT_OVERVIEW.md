# Project Overview — RedLink

> **Tagline:** Connecting Lives, Saving Lives.  
> **Reference:** `Assignment-10_CAT_0002` (Blood Donation Application)

---

## 1. Project Introduction

**RedLink** is a full-stack blood donation platform designed to connect blood donors with individuals in urgent need of blood. The application facilitates donor registration, blood donation request creation and tracking, donor discovery, role-based administration, financial funding support for the organization, and AI-assisted blood donation guidance.

This document defines the Phase 1 requirement analysis strictly derived from `Assignment-10_CAT_0002` and the agreed project technology stack.

---

## 2. Project Objectives

- Provide a user-friendly, responsive web platform that streamlines blood donation activities and connects donors with recipients.
- Enable seamless donor registration with blood group and geographic location (district and upazila) metadata.
- Support the full lifecycle of blood donation requests (`pending`, `inprogress`, `done`, `canceled`) with clear status transitions and donor assignment.
- Enforce Role-Based Access Control (RBAC) across **Donor**, **Volunteer**, and **Admin** roles.
- Protect private routes and backend APIs using authentication and JWT verification.
- Enable organizational funding through Stripe payment integration.
- Provide an AI-powered chatbot for general blood donation education while advising users to consult healthcare professionals for personal medical advice.

---

## 3. Target Users

| User Group | Description |
| :--- | :--- |
| **Public Visitors** | Unauthenticated users browsing the landing page, viewing pending blood donation requests, searching for donors (challenge feature), or asking the AI chatbot general questions. |
| **Donors** | Registered users (default role on signup) who can create blood donation requests, respond to others' pending requests, track their own requests, manage their profile, and contribute funds. |
| **Volunteers** | Elevated users assigned by an Admin who assist in managing all blood donation requests by viewing/filtering requests and updating donation statuses. |
| **Admins** | System administrators (assigned via database) with full access to user management (block/unblock, role assignment), all blood donation requests, and dashboard statistics. |

---

## 4. Project Scope

### 4.1 Mandatory Features
- **Public Website**: Landing page (`/`), public pending blood donation requests list, registration page, and login page.
- **Authentication & Profile**: Email/password registration (with ImageBB avatar upload, blood group, district, upazila) and login; private profile management (`/dashboard/profile`) with read-only email.
- **Donor Dashboard**: Welcome view with up to 3 recent requests (`/dashboard`), full personal request list with status filtering (`/dashboard/my-donation-requests`), and request creation (`/dashboard/create-donation-request`).
- **Admin Dashboard**: Overview statistics cards (`/dashboard`), user management with status filtering and role/block actions (`/dashboard/all-users`), and full management of all donation requests (`/dashboard/all-blood-donation-request`).
- **Volunteer Dashboard**: Overview statistics cards (`/dashboard`) and restricted access to all donation requests (`/dashboard/all-blood-donation-request` — view/filter and status update only).
- **Donation Request Details & Confirmation**: Private details page with a Donate modal that transitions a request from `pending` to `inprogress`.
- **Funding Page**: Private page displaying all user funds in tabular format with a "Give Fund" flow integrated with Stripe.

### 4.2 Challenge Features
- **Pagination**: Paginated tables for donation requests (and optionally all users).
- **Total Funding Metric**: Displaying total funds collected on the Admin and Volunteer dashboard home pages.
- **Public Donor Search**: Public search page allowing filtering by blood group, district, and upazila (empty by default until searched).
- **JWT API Protection**: Implementing JWT token verification to protect private backend APIs.
- **AI-Powered Blood Donation Chatbot**: Conversational assistant answering general questions on eligibility, preparation, donation process, and aftercare with a medical disclaimer.

### 4.3 Optional Features
- Website animations using Framer Motion or AOS.
- PDF export/download of donor search results from the Search page.
- Daily, weekly, and monthly donation request analytics charts on the Admin dashboard home page.

### 4.4 Out of Scope (Explicitly Excluded by Assignment)
- Email verification during registration.
- Forgot password / reset password flows.
- Social login (OAuth providers such as Google, GitHub, etc.).

---

## 5. Technology Stack

| Layer | Technology | Notes |
| :--- | :--- | :--- |
| **Frontend Framework** | Next.js (App Router) | TypeScript |
| **UI Component Library** | Shadcn UI | Responsive, accessible component system |
| **Authentication** | Better Auth | Configured with MongoDB Adapter |
| **Authorization** | JWT + RBAC | Protects private Express.js APIs and role-restricted actions |
| **Backend Framework** | Express.js | Modular architecture pattern |
| **Database** | MongoDB | Credentials secured via environment variables |
| **Payment Gateway** | Stripe | Used for the Funding feature |
| **Image Hosting** | ImageBB | Used for user avatar upload during registration |
| **Geolocation Data** | Bangladesh Geocode | District and upazila datasets (`nuhil/bangladesh-geocode`) |

---

## 6. Open Questions

1. **Content Management Scope**: Section 1 (Objective) and Section 2.1 (Admin Role) of the assignment PDF mention "content management", but no CMS, blog, or content-editing page is defined in Sections 4–11. Should content management be excluded unless clarified, or treated as managing donation/platform records?
2. **Template Artifact**: Page 11 of the assignment PDF references "Polling and Survey application" in its general guidelines. Confirm this is a template leftover and all requirements apply strictly to the Blood Donation Application (**RedLink**).
