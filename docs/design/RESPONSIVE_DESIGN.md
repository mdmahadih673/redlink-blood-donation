# Responsive Design & Accessibility — RedLink

> **Phase 3:** UI/UX Planning & Design  
> **Breakpoints:** Mobile (`< 768px`), Tablet (`768px–1023px`), Desktop (`>= 1024px`)

---

## 1. Breakpoint Behavior

| Area | Mobile (`< 768px`) | Tablet (`768px–1023px`) | Desktop (`>= 1024px`) |
| :--- | :--- | :--- | :--- |
| **Public Navbar** | Logo + Hamburger menu opening a slide-out Sheet | Logo + condensed links / Sheet | Full horizontal Navbar |
| **Home Banner & Contact** | Single-column stacked | 2-column compact | 2-column spacious (`max-w-7xl`) |
| **Card Grids** | 1 column | 2 columns | 3 columns (equal height/width) |
| **Dashboard Sidebar** | Hidden by default; top-left menu button opens Shadcn `Sheet` drawer | Collapsible or drawer sidebar | Persistent left sidebar (`240px–260px`) |
| **Dashboard Stat Cards** | 1 column stacked | 2–3 columns | 3 equal-width columns |

---

## 2. Responsive Tables & Forms

- **Tables:** All data tables (`My Donation Requests`, `All Users`, `All Blood Donation Requests`, `Funding`) are wrapped in `overflow-x-auto` containers with `min-w-full` so horizontal scrolling works cleanly on mobile without breaking page layout.
- **Forms:** Multi-column form pairs (`district` + `upazila`, `donationDate` + `donationTime`) stack to 1 column on mobile (`grid-cols-1 md:grid-cols-2`).
- **Modals & Dialogs:** Constrained to `max-w-md` with `mx-4` viewport padding on mobile (Donate modal, Delete confirmation modal, Stripe Give Fund modal).

---

## 3. Accessibility (a11y)

- **Contrast:** Primary crimson (`#DC2626`) with white text (`#FFFFFF`) and ink slate (`#0F172A`) on white/slate surfaces meet WCAG AA contrast ratios.
- **Keyboard & Focus:** All Shadcn UI primitives (buttons, inputs, selects, dialogs, dropdowns) support keyboard navigation and visible focus rings.
- **Semantic HTML & Labels:** Every form input has an explicit `<label>`, status badges include text (not color alone), and icon-only buttons (e.g., three-dot menu, mobile sidebar toggle) include `aria-label`.
