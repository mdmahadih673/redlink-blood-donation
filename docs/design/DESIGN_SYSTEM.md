# Design System — RedLink

> **Phase 3:** UI/UX Planning & Design  
> **Brand:** RedLink — *Connecting Lives, Saving Lives.*  
> **UI Foundation:** Shadcn UI + Tailwind CSS (Next.js App Router)

---

## 1. Brand Identity & Visual Direction

- **Aesthetic:** Clean, clinical-trustworthy, and human-centered. High-contrast editorial clarity with purposeful whitespace—avoiding generic AI-generated gradients, neon glows, or cluttered ("gobindo") layouts.
- **Tone:** Urgent yet calm; trustworthy for donors, recipients, and recruiters reviewing the platform.

---

## 2. Color Palette (HEX)

| Token | Role | HEX | Usage |
| :--- | :--- | :--- | :--- |
| `--primary` | Crimson Red | `#DC2626` | Primary CTAs (`Join as a donor`, `Donate`, `Request`), active brand accents |
| `--primary-hover` | Deep Crimson | `#B91C1C` | Hover/active states on primary buttons |
| `--primary-soft` | Rose Tint | `#FEF2F2` | Subtle alert backgrounds, active sidebar item highlight |
| `--background` | Pure Canvas | `#FFFFFF` | Main page and card backgrounds |
| `--surface` | Warm Slate | `#F8FAFC` | Dashboard canvas, secondary section backgrounds, table headers |
| `--border` | Hairline Gray | `#E2E8F0` | Card borders, table dividers, input outlines |
| `--text-primary` | Ink Slate | `#0F172A` | Headings, primary body copy |
| `--text-secondary` | Muted Slate | `#475569` | Labels, metadata, helper text |
| `--status-pending` | Amber | `#D97706` / `#FEF3C7` | `pending` donation request badge |
| `--status-inprogress` | Sky Blue | `#0284C7` / `#E0F2FE` | `inprogress` donation request badge |
| `--status-done` | Emerald | `#059669` / `#D1FAE5` | `done` donation request & `active` user badge |
| `--status-canceled` | Neutral/Rose | `#64748B` / `#F1F5F9` | `canceled` request badge (`#EF4444` / `#FEE2E2` for `blocked` user) |

---

## 3. Typography

- **Primary Font:** `Plus Jakarta Sans` or `Inter` (loaded via `next/font/google`) for crisp legibility in tables and forms.
- **Scale:**
  - **H1 (Hero):** `36px–48px` (`2.25rem–3rem`), `font-bold`, tight tracking (`-0.02em`).
  - **H2 (Section):** `24px–30px` (`1.5rem–1.875rem`), `font-semibold`.
  - **H3 (Card/Table Title):** `18px–20px` (`1.125rem–1.25rem`), `font-semibold`.
  - **Body:** `14px–16px` (`0.875rem–1rem`), `leading-relaxed` (`1.6`).
  - **Caption / Badge:** `12px` (`0.75rem`), `font-medium`.

---

## 4. Spacing, Radius, Shadows & Layout Rules

- **Spacing Scale:** 4px base unit (`4, 8, 12, 16, 24, 32, 48, 64px`). Section vertical padding: `48px–64px` on desktop, `32px` on mobile.
- **Border Radius:** `8px` (`rounded-lg`) for cards and modals; `6px` (`rounded-md`) for buttons and inputs; `9999px` (`rounded-full`) for status badges and avatars.
- **Shadows:** Minimalist—prefer `1px solid #E2E8F0` borders over heavy drop shadows; reserve `shadow-sm` for cards and `shadow-lg` for modals/dropdowns.
- **Layout:** Max container width `1280px` (`max-w-7xl`) centered on public pages; **full-width** fluid layout for `/dashboard/*`. Uniform image sizes and equal-height/width cards in grids.

---

## 5. Core Primitives (Shadcn UI)

- **Buttons:** Consistent height (`h-10` default, `h-9` table actions), clear variants (`default` `#DC2626`, `outline`, `ghost`, `destructive`).
- **Inputs & Selects:** `h-10`, `#E2E8F0` border, `#DC2626` focus ring, clear error text below field. Read-only fields (`email` on profile, `requesterName`/`Email`, `donorName`/`Email`) use muted `#F8FAFC` background.
- **Cards & Badges:** Equal-height cards in grids; pill-shaped status badges with semantic color pairs.

---

## 6. Iconography & Animation Guidelines

- **Icons:** `lucide-react` across all UI; **updated X logo** in the footer (not the legacy Twitter bird).
- **Animations (Optional Task):** If implemented with Framer Motion or AOS, restrict to subtle `150ms–250ms` fade/slide transitions on section entry and modal open—never block interaction or cause layout shift.
