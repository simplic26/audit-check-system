---
name: Administrative Integrity System
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#424654'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#737785'
  outline-variant: '#c3c6d6'
  surface-tint: '#0657ce'
  primary: '#003f9c'
  on-primary: '#ffffff'
  primary-container: '#0055cc'
  on-primary-container: '#c8d5ff'
  inverse-primary: '#b1c5ff'
  secondary: '#49607b'
  on-secondary: '#ffffff'
  secondary-container: '#c7dfff'
  on-secondary-container: '#4c637e'
  tertiary: '#7d2900'
  on-tertiary: '#ffffff'
  tertiary-container: '#a53800'
  on-tertiary-container: '#ffcab7'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae2ff'
  primary-fixed-dim: '#b1c5ff'
  on-primary-fixed: '#001947'
  on-primary-fixed-variant: '#00419f'
  secondary-fixed: '#d1e4ff'
  secondary-fixed-dim: '#b1c9e8'
  on-secondary-fixed: '#011d35'
  on-secondary-fixed-variant: '#314862'
  tertiary-fixed: '#ffdbcf'
  tertiary-fixed-dim: '#ffb59a'
  on-tertiary-fixed: '#380d00'
  on-tertiary-fixed-variant: '#802a00'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  display-lg:
    fontFamily: Noto Sans KR
    fontSize: 32px
    fontWeight: '700'
    lineHeight: '1.2'
  headline-md:
    fontFamily: Noto Sans KR
    fontSize: 24px
    fontWeight: '700'
    lineHeight: '1.33'
  headline-sm:
    fontFamily: Noto Sans KR
    fontSize: 20px
    fontWeight: '600'
    lineHeight: '1.4'
  title-lg:
    fontFamily: Noto Sans KR
    fontSize: 18px
    fontWeight: '600'
    lineHeight: '1.5'
  body-md:
    fontFamily: Noto Sans KR
    fontSize: 16px
    fontWeight: '400'
    lineHeight: '1.6'
  body-sm:
    fontFamily: Noto Sans KR
    fontSize: 14px
    fontWeight: '400'
    lineHeight: '1.6'
  label-md:
    fontFamily: Noto Sans KR
    fontSize: 13px
    fontWeight: '500'
    lineHeight: '1.2'
    letterSpacing: 0.02em
  label-xs:
    fontFamily: Noto Sans KR
    fontSize: 11px
    fontWeight: '600'
    lineHeight: '1.2'
    letterSpacing: 0.05em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  base: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  sidebar_width: 260px
  container_max_width: 1440px
---

## Brand & Style
The design system is engineered for the South Korean public sector, focusing on the rigorous requirements of IT contract auditing. The brand personality is **authoritative, meticulous, and transparent**. It balances the gravity of government administration with the efficiency of a modern SaaS dashboard.

The visual style is **Corporate / Modern**, characterized by a highly structured layout, high legibility, and a restrained use of color to minimize cognitive load during complex data reviews. It prioritizes functional clarity over decorative elements, ensuring that auditors can identify discrepancies and compliance status at a glance.

## Colors
The palette is rooted in "Administrative Blue," symbolizing trust and officialdom. 
- **Primary (#0055CC):** Used for primary actions, active navigation states, and key brand touchpoints.
- **Secondary Blue-Gray (#4A617C):** Applied to secondary UI elements like sidebar backgrounds or header accents to provide a professional depth without the harshness of pure black.
- **Neutral Grays:** A sophisticated scale of cool grays is used for borders, subtle backgrounds, and metadata.
- **Semantic Colors:** Status badges use a specific palette:
  - `정상` (Normal) / `완료` (Complete) / `적정` (Proper): Green-600
  - `진행중` (In Progress): Blue-500
  - `확인필요` (Action Required): Orange-500
  - `갱신필요` (Renewal Needed) / `부적정` (Improper): Red-600

## Typography
This design system utilizes **Noto Sans KR** for its exceptional legibility in technical and administrative contexts. 
- **Hierarchy:** Use bold weights (700) sparingly for section headers. Semi-bold (600) is preferred for card titles and table headers to maintain a clean, professional density.
- **Body Text:** Standardized at 14px and 16px to accommodate dense data sets while remaining accessible.
- **Data Labels:** Small, capitalized-style labels (11px-13px) are used for table column headers and metadata descriptions to maximize vertical space.

## Layout & Spacing
The layout follows a **Fixed-Fluid Hybrid** model. The sidebar remains fixed at 260px, while the main content area utilizes a fluid grid that caps at 1440px to prevent excessive line lengths in data tables.

- **Grid:** A 12-column system is used within the main content area.
- **Gutters:** Standardized 24px gutters provide breathing room between information-dense cards.
- **Density:** The design system employs "Information Density" modes. The default is 'Compact' for audit tables and 'Comfortable' for general dashboard overviews.
- **Mobile/Tablet:** On smaller screens, the sidebar collapses into a hamburger menu, and 12-column grids reflow into single columns with 16px margins.

## Elevation & Depth
To maintain a "clean enterprise" feel, the design system avoids heavy shadows. Instead, it uses **Tonal Layers** and **Low-Contrast Outlines**.

- **Level 0 (Background):** #F8FAFC (Light Gray-Blue tint) to reduce eye strain.
- **Level 1 (Cards/Surface):** White (#FFFFFF) with a 1px solid border (#E2E8F0). No shadow.
- **Level 2 (Dropdowns/Modals):** White with a subtle, diffused shadow (0px 4px 12px rgba(0, 0, 0, 0.08)) and a 1px border.
- **Interactive States:** Subtle background shifts (e.g., White to Gray-50) rather than elevation changes are used for hover states on list items.

## Shapes
The design system adopts a **Soft (Level 1)** roundedness profile. This 4px (0.25rem) radius reflects a contemporary SaaS aesthetic while remaining sufficiently sharp to convey administrative discipline.

- **Buttons/Inputs:** 4px radius.
- **Cards:** 8px (rounded-lg) for the container, providing a clear but subtle distinction from the background.
- **Badges:** Fully rounded (pill-shaped) to differentiate them from interactive buttons.

## Components
- **Buttons:** 
  - *Primary:* Solid #0055CC with white text. 
  - *Secondary:* Ghost style with #0055CC border and text.
- **Data Tables:** High-density rows (40px height). Headers use a light gray background (#F1F5F9) and semi-bold text. Zebra striping is not used; instead, use 1px bottom borders.
- **Status Badges:** Compact labels with a subtle tinted background (10% opacity of the semantic color) and high-contrast text of the same hue.
- **Sidebar Navigation:** Dark themed (#0F172A) or Slate-Gray (#1E293B). Active states should use a left-edge "Primary Blue" accent bar and a slight background highlight.
- **Input Fields:** 1px border (#CBD5E1). On focus, the border changes to Primary Blue with a 2px outer glow (ring) of 20% opacity.
- **Audit Cards:** Summary cards at the top of the dashboard using large "Display" typography for key metrics (e.g., "부적정 12건").