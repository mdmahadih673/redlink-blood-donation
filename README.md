# RedLink — Blood Donation Platform

RedLink is a full-stack blood donation platform designed to connect people who need blood with eligible donors. It provides tools for donor discovery, donation request management, volunteer coordination, funding, communication, and administration.

## Table of Contents

1. [Project Overview](#project-overview)
2. [User Roles](#user-roles)
3. [Features](#features)
4. [Technology Stack](#technology-stack)
5. [System Architecture](#system-architecture)
6. [Authentication and Authorization](#authentication-and-authorization)
7. [Project Structure](#project-structure)
8. [Frontend Architecture](#frontend-architecture)
9. [Backend Architecture](#backend-architecture)
10. [Database and Data Management](#database-and-data-management)
11. [API Communication](#api-communication)
12. [Third-Party Integrations](#third-party-integrations)
13. [Installation and Setup](#installation-and-setup)
14. [Environment Variables](#environment-variables)
15. [Development Commands](#development-commands)
16. [Testing](#testing)
17. [Security](#security)
18. [Deployment](#deployment)
19. [Application Workflows](#application-workflows)

---

## Project Overview

RedLink aims to simplify blood donation coordination through a centralized platform.

It connects donors, people requesting blood, volunteers, and administrators through a role-based application.

The platform provides:

- Donor registration and profile management.
- Donor search and discovery.
- Blood donation request management.
- Role-based dashboards.
- Funding and payment functionality.
- Notifications and messaging.
- Administrative management.
- AI-powered chatbot assistance.
- Contact and email communication.

**Live Application:** https://redlinkclient.vercel.app/

**Backend API:** https://redlinkserver.vercel.app/

---

## User Roles

RedLink supports three primary user roles.

| Role | Responsibilities |
|---|---|
| Donor | Maintain donor profile, search donation opportunities, and participate in donation activities. |
| Volunteer | Help coordinate donation requests and related activities. |
| Admin | Manage users, donation requests, and administrative operations. |

Account status is also enforced. Blocked users cannot access protected operations.

---

## Features

### 1. Authentication System

- Email and password authentication.
- Google OAuth authentication.
- Better Auth session management.
- JWT-based API authentication.
- Protected routes.
- Role-based access control.
- Blocked-user protection.

### 2. Donor Management

- Donor registration.
- Donor profile management.
- Blood group information.
- District and upazila information.
- Last donation date.
- Donation availability.
- Emergency contact information.
- Temporary donation deferral.

### 3. Donor Search

- Search registered donors.
- Filter available donor information.
- Discover donors based on supported search criteria.
- Paginated search results.

### 4. Donation Request Management

- Create donation requests.
- View donation requests.
- Manage request information.
- Update request status.
- Administrative request management.
- Request-related notifications.

### 5. Dashboards

Separate dashboard experiences for donors, volunteers, and administrators.

Admin features include:

- User management.
- User blocking and unblocking.
- Donation request management.
- Platform statistics.
- Donation activity charts.
- Administrative profile management.

### 6. Funding and Payments

- Funding functionality.
- Stripe payment integration.
- Payment record management.
- Webhook-based payment event verification.

### 7. Notifications and Messaging

- Recipient-specific notifications.
- Donation request notifications.
- Request status updates.
- Donation confirmation notifications.
- Messaging functionality.
- Recipient-scoped access.

### 8. AI Chatbot

- Gemini-powered chatbot integration.
- Streaming responses.
- Conversation history.
- Safety-focused healthcare guidance.

The chatbot does not provide medical diagnoses or prescribe medication.

### 9. Contact System

- Contact form.
- Input validation.
- Express API integration.
- Resend email integration.

### 10. User Interface

- Responsive layouts.
- Reusable UI components.
- Skeleton loading states.
- Loading, empty, and error states.
- Smooth UI animations.
- Reduced-motion support.

---

## Technology Stack

| Category | Technology | Purpose |
|---|---|---|
| Frontend | Next.js | Application framework and routing |
| UI Library | React | Component-based interface |
| Language | TypeScript | Type safety |
| Styling | Tailwind CSS | Utility-first styling |
| Components | shadcn/ui | Reusable UI components |
| Backend | Node.js | Server runtime |
| API Framework | Express.js | REST API |
| Database | MongoDB | Persistent data storage |
| ODM | Mongoose | Database modeling |
| Authentication | Better Auth | Authentication and sessions |
| API Security | JWT / JWKS | Token verification |
| Validation | Zod | Request validation |
| Payments | Stripe | Payment processing |
| Image Hosting | ImageBB | Profile image hosting |
| Email | Resend | Email delivery |
| AI | Google Gemini | Chatbot integration |
| Testing | Project-configured test tools | Automated testing |
| Deployment | Vercel and backend hosting | Application deployment |

---

## System Architecture

RedLink follows a client-server architecture.

```mermaid
flowchart TD
    A[User / Browser] --> B[Next.js Frontend]
    B --> C[Better Auth]
    B -->|Bearer JWT| D[Express Backend API]
    C --> D
    D --> E[Authentication Middleware]
    E --> F[Authorization / RBAC]
    F --> G[Controllers and Services]
    G --> H[(MongoDB)]
    G --> I[Stripe]
    G --> J[ImageBB]
    G --> K[Resend]
    G --> L[Google Gemini]
    I -->|Webhook Events| D
```

### Architecture Responsibilities

**Frontend**
- Displays the application interface.
- Handles user interaction.
- Manages UI state.
- Sends API requests.
- Displays API responses.

**Backend**
- Handles API requests.
- Verifies authentication tokens.
- Enforces authorization.
- Validates incoming data.
- Executes business logic.
- Communicates with MongoDB and external services.

**Database**
- Stores users and application records.
- Stores donation-related information.
- Stores funding, payment, notification, and messaging data.

---

## Authentication and Authorization

RedLink uses Better Auth for authentication and JWT for communication between the frontend and Express backend.

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant BetterAuth
    participant Backend
    participant Database

    User->>Frontend: Sign in
    Frontend->>BetterAuth: Authentication request
    BetterAuth-->>Frontend: Session and JWT
    Frontend->>Backend: API request with Bearer token
    Backend->>Backend: Verify JWT using JWKS
    Backend->>Database: Load current user
    Database-->>Backend: User information
    Backend->>Backend: Check role and account status
    Backend-->>Frontend: API response
    Frontend-->>User: Display result
```

### Security Checks

- JWT signature verification.
- Token expiration validation.
- Issuer and audience validation.
- User status verification.
- Role-based authorization.
- Resource ownership checks.
- Blocked-user protection.

The backend independently enforces access permissions.

---

## Project Structure

The following is a conceptual overview of the project organization.

```text
redlink-blood-donation/
│
├── client/
│   ├── src/
│   │   ├── app/
│   │   │   ├── admin/
│   │   │   ├── dashboard/
│   │   │   ├── donors/
│   │   │   ├── donation-requests/
│   │   │   ├── funding/
│   │   │   └── ...
│   │   │
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── lib/
│   │   │   └── fetching/
│   │   │       ├── admin/
│   │   │       ├── auth/
│   │   │       ├── chat/
│   │   │       ├── contact/
│   │   │       ├── core/
│   │   │       ├── donation-requests/
│   │   │       ├── donors/
│   │   │       ├── funding/
│   │   │       ├── messages/
│   │   │       ├── notifications/
│   │   │       └── users/
│   │   │
│   │   └── types/
│   │
│   ├── tests/
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── services/
│   │   └── types/
│   │
│   ├── tests/
│   └── package.json
│
├── docs/
│   ├── requirements/
│   ├── architecture/
│   ├── design/
│   └── audit/
│
└── README.md
```

---

## Frontend Architecture

The frontend uses Next.js App Router and TypeScript.

### App Router

The `app/` directory contains application routes, layouts, and loading boundaries.

### Components

Reusable components are organized separately from route-level pages.

### Hooks

Custom React hooks handle reusable client-side behavior.

### Types

TypeScript types define data contracts and improve type safety.

### Centralized API Fetching

All frontend API request logic is organized under:

```text
client/src/lib/fetching/
```

Modules are separated by responsibility:

- `admin/`
- `auth/`
- `chat/`
- `contact/`
- `core/`
- `donation-requests/`
- `donors/`
- `funding/`
- `messages/`
- `notifications/`
- `users/`

Shared API configuration, token handling, and common request behavior are maintained in `core/`.

This approach keeps API communication separate from UI components.

---

## Backend Architecture

The backend is built with Express.js and TypeScript.

### Routes

Define API endpoints and connect middleware with controllers.

### Controllers

Handle HTTP requests and responses.

### Services

Contain business logic and coordinate application operations.

### Models

Define MongoDB schemas and database operations through Mongoose.

### Middleware

Handle:

- Authentication.
- Authorization.
- Request validation.
- Shared request processing.

### Config

Contains application and external service configuration.

---

## Database and Data Management

MongoDB is used as the primary database.

Mongoose manages application-level schemas and database operations.

The application stores information related to:

- User profiles.
- Authentication and sessions.
- Donation requests.
- Funding and payments.
- Notifications.
- Messages.

### User Profile Information

Profile data includes relevant fields such as:

- Name.
- Email.
- Role.
- Account status.
- Blood group.
- District.
- Upazila.
- Last donation date.
- Donation availability.
- Medical history.
- Temporary deferral.
- Emergency contact.

Exact schema definitions and collection names are maintained in the backend source code and authentication configuration.

---

## API Communication

The frontend communicates with the Express backend through HTTP API requests.

### Request Flow

1. User interacts with a frontend page.
2. Frontend calls the relevant fetching module.
3. Shared API configuration handles the request.
4. Authentication token is attached when required.
5. Express receives the request.
6. Middleware verifies authentication and permissions.
7. Controller and service execute the operation.
8. MongoDB returns or stores the required data.
9. Backend sends a response.
10. Frontend updates the UI.

The centralized fetching architecture reduces duplicate request logic and improves maintainability.

---

## Third-Party Integrations

| Service | Usage |
|---|---|
| Better Auth | Authentication and session management |
| Google OAuth | Social authentication |
| Stripe | Funding and payment processing |
| ImageBB | Profile image hosting |
| Resend | Contact email delivery |
| Google Gemini | AI chatbot |

API keys and private credentials must remain in server-side environment variables.

---

## Installation and Setup

### Prerequisites

- Node.js
- npm
- MongoDB
- Git

### 1. Clone Repository

```bash
git clone https://github.com/mdmahadi673/redlink-blood-donation.git

cd redlink-blood-donation
```

If the client is configured as a Git submodule:

```bash
git submodule update --init --recursive
```

### 2. Install Backend Dependencies

```bash
cd server
npm install
```

### 3. Install Frontend Dependencies

Open another terminal:

```bash
cd client
npm install
```

### 4. Configure Environment Variables

Create local environment files using the available `.env.example` files.

PowerShell:

```powershell
Copy-Item .env.example .env
```

Configure the required environment variables before starting the applications.

### 5. Start Development Servers

Use the scripts defined in the respective `package.json` files.

```bash
npm run dev
```

Start the frontend and backend in separate terminals.

---

## Environment Variables

The project uses environment variables for database access, authentication, API configuration, and external integrations.

| Configuration | Purpose |
|---|---|
| MongoDB URI | Database connection |
| Better Auth secret | Authentication security |
| Better Auth URL | Authentication base URL |
| Google Client ID | Google OAuth |
| Google Client Secret | Google OAuth |
| API Base URL | Frontend-to-backend communication |
| Stripe Secret Key | Payment operations |
| Stripe Webhook Secret | Webhook verification |
| ImageBB API Key | Image uploads |
| Resend API Key | Email delivery |
| Contact Sender Email | Contact email sender |
| Gemini API Key | AI chatbot |

Refer to the actual `.env.example` files for exact variable names and requirements.

**Never commit real credentials, passwords, API keys, or production database connection strings.**

---

## Development Commands

Available commands may differ between the client and server packages.

List the configured commands:

```bash
npm run
```

Common project operations include:

```bash
npm test
npm run typecheck
npm run lint
npm run build
```

Run commands from the relevant package directory.

---

## Testing

The project includes separate frontend and backend test suites.

Important testing areas include:

- Authentication.
- JWT verification.
- Role-based access control.
- Blocked-user protection.
- API behavior.
- Business logic.
- Donation request operations.
- Payment and webhook behavior.
- Chatbot safety behavior.

Run the configured test scripts before submitting changes.

Automated tests should be supplemented with manual browser testing of critical production flows.

---

## Security

RedLink follows several important security practices:

- JWT signature verification.
- Server-side authorization.
- Role-based access control.
- Ownership validation.
- Blocked-user protection.
- Input validation.
- Secure environment configuration.
- Payment webhook signature verification.
- Recipient-scoped notifications and messaging.
- Separation of development and production databases.

Private credentials must never be exposed in client-side code or committed to Git.

---

## Deployment

### Frontend

**Platform:** Vercel

**Production URL:**

https://redlinkclient.vercel.app/

### Backend

**Production URL:**

https://redlinkserver.vercel.app/

Deployment requires correctly configured environment variables, database connectivity, authentication origins, OAuth callback URLs, and external service credentials.

After deployment, verify authentication, protected routes, donation workflows, funding, and other important application features.

---

## Application Workflows

### Donation Request Workflow

```mermaid
flowchart TD
    A[User Login] --> B[Open Donation Request Form]
    B --> C[Submit Request]
    C --> D[Backend Validation]
    D --> E[Save Request to MongoDB]
    E --> F[Request Available to Authorized Users]
    F --> G[Relevant Notifications]
    G --> H[Request Status Management]
```

### Funding Workflow

```mermaid
flowchart TD
    A[User Starts Funding] --> B[Backend Creates Payment]
    B --> C[Stripe Payment Flow]
    C --> D[Stripe Sends Webhook]
    D --> E[Verify Webhook Signature]
    E --> F[Update Payment Record]
    F --> G[Display Verified Payment Status]
```

### Admin Management Workflow

```mermaid
flowchart TD
    A[Admin Login] --> B[Backend Authentication]
    B --> C[Admin Role Verification]
    C --> D[Admin Dashboard]
    D --> E[Manage Users]
    D --> F[Manage Donation Requests]
    D --> G[View Platform Statistics]
```

---

## Contribution Workflow

1. Understand the existing project architecture.
2. Keep changes focused and maintainable.
3. Preserve existing business logic.
4. Add or update tests when necessary.
5. Run tests and typechecks.
6. Run production builds.
7. Review changes before committing.

---

## Project Documentation

Additional technical documentation is available in the `docs/` directory:

- Requirements documentation.
- System architecture.
- UI/UX design documentation.
- Data and database documentation.
- Final audit reports.

For detailed implementation behavior, refer to the source code and corresponding technical documentation.

---

**RedLink — Connecting People Through Blood Donation.**
