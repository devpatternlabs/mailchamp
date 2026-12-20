---
name: the design system
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#424656'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#727687'
  outline-variant: '#c2c6d8'
  surface-tint: '#0054d6'
  primary: '#0050cb'
  on-primary: '#ffffff'
  primary-container: '#0066ff'
  on-primary-container: '#f8f7ff'
  inverse-primary: '#b3c5ff'
  secondary: '#515f78'
  on-secondary: '#ffffff'
  secondary-container: '#d2e0fe'
  on-secondary-container: '#55637d'
  tertiary: '#a33200'
  on-tertiary: '#ffffff'
  tertiary-container: '#cc4204'
  on-tertiary-container: '#fff6f4'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#dae1ff'
  primary-fixed-dim: '#b3c5ff'
  on-primary-fixed: '#001849'
  on-primary-fixed-variant: '#003fa4'
  secondary-fixed: '#d6e3ff'
  secondary-fixed-dim: '#b9c7e4'
  on-secondary-fixed: '#0d1c32'
  on-secondary-fixed-variant: '#39475f'
  tertiary-fixed: '#ffdbd0'
  tertiary-fixed-dim: '#ffb59d'
  on-tertiary-fixed: '#390c00'
  on-tertiary-fixed-variant: '#832600'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  headline-xl:
    fontFamily: Inter
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Inter
    fontSize: 36px
    fontWeight: '600'
    lineHeight: 44px
    letterSpacing: -0.01em
  headline-md:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  headline-sm:
    fontFamily: Inter
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-sm:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '500'
    lineHeight: 20px
  label-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 24px
  margin: 32px
  space-xs: 4px
  space-sm: 8px
  space-md: 16px
  space-lg: 24px
  space-xl: 48px
---

## Brand & Style

This design system targets enterprise professionals, cloud architects, and modern marketers. The brand personality is authoritative yet approachable, engineering-driven yet polished. The visual identity relies on a Corporate / Modern style with subtle influences of minimalism to convey reliability, precision, and high-performance scalability.

The UI evokes an emotional response of absolute confidence, security, and effortless efficiency. Every interaction is designed to feel crisp, deterministic, and frictionless.

## Colors

The palette establishes high contrast and clear functional hierarchy. The vibrant electric blue serves as the primary action color, drawing focus to key conversion points and interactive states. Deep navy grounds the structural anchors of the application, framing headers and footers with an air of enterprise authority. Clean slate and stark white surfaces create an expansive, distraction-free canvas for data visualization and marketing content.

- **Primary:** `#0066FF` (Vibrant Electric Blue)
- **Secondary:** `#0A192F` (Deep Navy)
- **Surface / Neutral:** `#F8FAFC` (Clean Slate) paired with pure `#FFFFFF` for elevated containers
- **Text / Contrast:** `#0F172A` for primary body typography, `#64748B` for secondary labels

## Typography

Typography is systematic and utilitarian, relying on Inter to deliver exceptional legibility at any scale. Font weights are strictly curated to maintain scannability across dense dashboards and expansive marketing landing pages. 

For viewports below 768px, scale down large headlines using proportional fluid adjustments: map `headline-xl` to 36px and `headline-lg` to 28px to prevent awkward text wrapping on mobile devices.

## Layout & Spacing

This design system utilizes a 12-column fluid grid system paired with fixed maximum container widths for large desktop viewports. The layout rhythm is anchored by an 8px base grid, ensuring consistent vertical and horizontal alignment across all breakpoints.

- **Breakpoints:** Mobile (< 640px), Tablet (640px – 1024px), Desktop (> 1024px).
- **Desktop Margins:** Outer canvas margins scale to 32px, with a 24px column gutter.
- **Mobile Adjustments:** Outer margins collapse to 16px, and multi-column marketing layouts reflow into a single stacked column sequence.

## Elevation & Depth

Visual hierarchy relies on a hybrid approach combining tonal surface layers with low-contrast outlines. Avoid heavy drop shadows; instead, use subtle boundary delineation via 1px neutral borders (`#E2E8F0`) on pristine white cards (`#FFFFFF`) sitting against the slate background (`#F8FAFC`). 

For interactive floating elements like dropdown menus, modals, and tooltips, apply ambient shadows featuring low-opacity, deep navy tints (`rgba(10, 25, 47, 0.08)`) with wide blur radiuses to emulate natural light diffusion.

## Shapes

The shape language is controlled and precise, utilizing a soft structural geometry. Base UI elements feature a default 0.25rem roundedness (`rounded`), communicating modern software craftsmanship without leaning into casual consumer aesthetics. Larger structural containers and cards utilize 0.5rem (`rounded-lg`), while badges and interactive tags employ pill-shaped geometries for clear categorization.

## Components

### Buttons
Primary buttons utilize the electric blue fill (`#0066FF`) with stark white label text and a subtle state transition to a deeper blue shade on hover. Secondary actions use ghost or outlined variants featuring neutral borders and slate hover states.

### Chips & Tags
Compact indicator badges use soft neutral backgrounds with high-contrast text or primary-tinted fills for active states, utilizing pill-shaped roundedness.

### Input Fields
Form controls feature clean white surfaces, 1px neutral borders, and clear focus states highlighted by a 2px electric blue ring. Floating or external labels must use `label-md` typography.

### Checkboxes & Radio Buttons
Geometric and crisp, using square inputs with subtle rounded corners for checkboxes and perfect circles for radio elements, checked states fill instantly with the primary electric blue.

### Cards
Structured containers featuring pure white backgrounds, subtle 1px slate borders, and generous internal padding matching the `space-lg` token.

### Additional Components
- **Data Tables:** High-density rows with alternating subtle background tints and sticky header rows anchored in deep navy.
- **Metric Widgets:** Large-scale data readouts combining `headline-lg` metrics with compact `label-sm` trend indicators.