---
name: Modernized Editorial System
colors:
  surface: '#fff8f5'
  surface-dim: '#e7d7cc'
  surface-bright: '#fff8f5'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#fff1e8'
  surface-container: '#fbebdf'
  surface-container-high: '#f5e5da'
  surface-container-highest: '#f0e0d4'
  on-surface: '#221a13'
  on-surface-variant: '#4c4732'
  inverse-surface: '#382f27'
  inverse-on-surface: '#feeee2'
  outline: '#7d775f'
  outline-variant: '#cec6ab'
  surface-tint: '#6d5e00'
  primary: '#6d5e00'
  on-primary: '#ffffff'
  primary-container: '#ffe01b'
  on-primary-container: '#726300'
  inverse-primary: '#e2c600'
  secondary: '#306858'
  on-secondary: '#ffffff'
  secondary-container: '#b4efda'
  on-secondary-container: '#376e5e'
  tertiary: '#00696b'
  on-tertiary: '#ffffff'
  tertiary-container: '#00f9fd'
  on-tertiary-container: '#006f71'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffe241'
  primary-fixed-dim: '#e2c600'
  on-primary-fixed: '#211b00'
  on-primary-fixed-variant: '#524700'
  secondary-fixed: '#b4efda'
  secondary-fixed-dim: '#99d2be'
  on-secondary-fixed: '#002018'
  on-secondary-fixed-variant: '#145041'
  tertiary-fixed: '#0ffbff'
  tertiary-fixed-dim: '#00dce0'
  on-tertiary-fixed: '#002020'
  on-tertiary-fixed-variant: '#004f51'
  background: '#fff8f5'
  on-background: '#221a13'
  surface-variant: '#f0e0d4'
  background-cream: '#FDFDFD'
  surface-alt: '#F4F4F4'
typography:
  headline-xl:
    fontFamily: Space Grotesk
    fontSize: 56px
    fontWeight: '700'
    lineHeight: 64px
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Space Grotesk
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
  headline-lg-mobile:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-xl-mobile:
    fontFamily: Space Grotesk
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.03em
rounded:
  sm: 0.125rem
  DEFAULT: 0.25rem
  md: 0.375rem
  lg: 0.5rem
  xl: 0.75rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 3rem
---

## Brand & Style

This design system channels a bold, expressive editorial aesthetic rooted in contemporary creative tooling. It balances high-impact signature branding with refined, utilitarian foundations to evoke confidence, optimism, and creative empowerment. 

The visual style merges high-contrast minimalism with tactile, graphic warmth. It relies on generous whitespace, striking structural typography pairings, and a punchy, unmistakable accent color balanced by deep charcoal and soft cream backgrounds.

## Colors

The color palette anchors its personality in an unmistakable signature yellow, offset by a rich deep forest green secondary tone and grounded by deep charcoal for maximum legibility. 

- **Primary (`#FFE01B`):** Used exclusively for high-priority calls to action, active states, and brand-defining focal points.
- **Secondary (`#124E3F`):** A sophisticated deep forest green used for secondary accents, badges, and contextual contrast.
- **Neutral (`#241C15`):** Deep charcoal acting as the primary text and structural border color, offering a softer yet higher-contrast alternative to pure black.
- **Backgrounds:** Built upon pristine cream and warm off-white surfaces (`#FDFDFD`, `#F4F4F4`) to maintain an airy, editorial reading experience.

## Typography

The typographic hierarchy pairs a high-character geometric grotesque for headlines with a clean, highly legible neutral sans-serif for body copy. Headlines demand attention with tight letter-spacing and substantial weight, while body text prioritizes scanning efficiency and extended reading comfort. Ensure responsive scaling drops oversized display titles to mobile-optimized variants on smaller viewports.

## Layout & Spacing

This design system uses a flexible 12-column fluid grid system paired with generous outer canvas margins to enforce an expansive, breathable editorial layout. 

- **Grid Structure:** Fluid columns with 24px (`1.5rem`) gutters scale smoothly across viewports, while outer margins expand on desktop to preserve optimal content line lengths.
- **Breakpoints:** Mobile (< 768px) uses single-column stacking with 16px margins; Tablet (768px – 1024px) adapts to a multi-column flow with 24px margins; Desktop (> 1024px) unlocks full multi-column grid orchestration with expansive whitespace.
- **Rhythm:** Spacing relies on a predictable scale where component padding and layout gaps leverage defined tokens (`space-xs` through `space-xl`) to maintain rhythmic consistency.

## Elevation & Depth

Visual hierarchy is achieved primarily through a high-contrast structural approach rather than heavy drop shadows. 

- **Low-Contrast Outlines & Crisp Borders:** Surfaces are distinguished using sharp 2px solid borders in deep charcoal (`#241C15`), creating a graphic, ink-on-paper feeling.
- **Tonal Layering:** Depth is communicated via subtle background shifts between the cream canvas (`#FDFDFD`) and elevated surface containers (`#F4F4F4`).
- **Accent Elevation:** Interactive states leverage solid signature yellow fills to push elements forward in the visual hierarchy without relying on traditional multi-layered blurring.

<div>
## Shapes

The shape language utilizes crisp, intentional geometry with restrained rounding (Level 1: 0.25rem base, scaling up to 0.5rem for large containers). This strikes a balance between approachable modernity and structural precision, avoiding overly soft pills or harsh zero-radius corners in favor of clean, confident rectangles with defined borders.
</div>

## Components

- **Buttons:** Primary actions feature solid signature yellow (`#FFE01B`) backgrounds with deep charcoal bold labels, crisp borders, and a sharp hover state offset. Secondary actions use transparent backgrounds with solid charcoal borders.
- **Chips & Badges:** Compact tagging elements utilizing soft surface-alt backgrounds (`#F4F4F4`) with dark text and tight padding, ideal for metadata and status indicators.
- **Lists:** Clean typographic separation with generous vertical padding, subtle divider lines, and optional leading avatar or icon slots.
- **Checkboxes & Radio Buttons:** Custom-rendered geometric boxes with high-contrast active fill states, prioritizing immediate visual feedback and accessibility.
- **Input Fields:** Generous touch targets with 2px solid charcoal borders, soft cream fill backgrounds, clear floating or external labels, and distinct focus states highlighted in the primary yellow.
- **Cards:** Content containers featuring solid borders, light neutral background fills, and ample internal padding, designed to house media, text, and actions within a distinct graphic boundary.
- **Additional Components:** Hero banners with split-screen typography and solid accent blocks, modular pricing/feature tables with high-contrast header cells, and inline newsletter subscription bars.