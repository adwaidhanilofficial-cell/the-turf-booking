---
name: TURF Customer Experience
colors:
  surface: '#edfdf2'
  surface-dim: '#ceded3'
  surface-bright: '#edfdf2'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#e7f8ed'
  surface-container: '#e2f2e7'
  surface-container-high: '#dcece1'
  surface-container-highest: '#d6e6dc'
  on-surface: '#111e18'
  on-surface-variant: '#3e4941'
  inverse-surface: '#26332c'
  inverse-on-surface: '#e5f5ea'
  outline: '#6e7a70'
  outline-variant: '#bdcabe'
  surface-tint: '#006d42'
  primary: '#006a40'
  on-primary: '#ffffff'
  primary-container: '#008652'
  on-primary-container: '#f6fff5'
  inverse-primary: '#71db9f'
  secondary: '#51625d'
  on-secondary: '#ffffff'
  secondary-container: '#d4e7e0'
  on-secondary-container: '#576863'
  tertiary: '#5a5c5c'
  on-tertiary: '#ffffff'
  tertiary-container: '#737575'
  on-tertiary-container: '#fcfcfc'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#8ef8ba'
  primary-fixed-dim: '#71db9f'
  on-primary-fixed: '#002111'
  on-primary-fixed-variant: '#005230'
  secondary-fixed: '#d4e7e0'
  secondary-fixed-dim: '#b8cbc4'
  on-secondary-fixed: '#0e1e1b'
  on-secondary-fixed-variant: '#394a45'
  tertiary-fixed: '#e2e2e2'
  tertiary-fixed-dim: '#c6c6c7'
  on-tertiary-fixed: '#1a1c1c'
  on-tertiary-fixed-variant: '#454747'
  background: '#edfdf2'
  on-background: '#111e18'
  surface-variant: '#d6e6dc'
typography:
  headline-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 24px
    fontWeight: '700'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 10px
    fontWeight: '600'
    lineHeight: 14px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1.25rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system establishes a vibrant, accessible, and energetic mobile-first experience for TURF customers. The personality is grounded yet optimistic, encouraging outdoor activity, local community engagement, and effortless service booking. We evoke an emotional response of freshness, reliability, and modern ease through high-clarity layouts and nature-inspired hues.

The chosen design style is a refined **Modern Minimalist** approach optimized for high-density mobile interactions. It relies on crisp typographic hierarchy, generous whitespace, soft rounded surfaces, and purposeful, high-contrast accents to guide the user naturally through service discovery and booking flows.

## Colors

The color palette is anchored by a commanding emerald primary (`#0D8A56`) that signifies growth, trust, and action. Supporting this is a fresh mint surface accent (`#E7FAF3`) used for subtle containers, background highlights, and active states. Pure white (`#FFFFFF`) is reserved for elevated cards and primary surface containers, ensuring maximum legibility against the mint canvas. For dark mode, the palette transitions to a deep near-black emerald (`#06130D`) that reduces eye strain while maintaining brand continuity.

## Typography

Using Plus Jakarta Sans exclusively across all levels creates a welcoming, soft, and contemporary geometric voice. Headlines feature tight letter-spacing for punchy readability on mobile viewports, while body and label styles maintain generous x-heights to ensure effortless scanning of service details, pricing, and booking slots.

## Layout & Spacing

The layout is built on a responsive 4-column fluid grid tailored for mobile screens, supported by a consistent 1.25rem outer canvas margin and 1rem gutters. We employ a strict 4px/8px baseline rhythm through our `space-*` scale to maintain proportional vertical rhythm across cards, lists, and form elements. Content stacks vertically with predictable progression, utilizing generous bottom padding on mobile viewports to prevent clipping by native device navigation bars.

## Elevation & Depth

Depth is communicated primarily through tonal layering and ambient shadows rather than stark borders. Pure white cards sit softly upon the mint background using diffused, low-opacity emerald-tinted shadows (`rgba(13, 138, 86, 0.08)`). Interactive elements utilize subtle surface shifts on press, keeping the interface feeling lightweight, tactile, and uncluttered.

## Shapes

A friendly, rounded shape language (`rounded` level 2) defines the system. Cards, input fields, and standard buttons utilize a 0.5rem border radius, while prominent containers and modal sheets adopt larger radii (`1rem` to `1.5rem`). Pill-shaped badges and chips are utilized for filters and status tags to reinforce the soft, approachable brand narrative.

## Components

- **Buttons:** Primary action buttons feature solid emerald fills (`#0D8A56`) with white label text and generous touch targets (min 48px height). Secondary buttons utilize mint surfaces with emerald text.
- **Chips:** Pill-shaped interactive tags used for category filtering, featuring neutral outlines that transition to solid mint surfaces when selected.
- **Lists:** Clean rows with leading iconography or avatars, clear primary text, secondary subtext, and trailing chevrons or status indicators, separated by subtle hairline dividers.
- **Checkboxes & Radio Buttons:** Custom-styled circular and square controls utilizing the emerald primary color for active checked states with smooth micro-animations.
- **Input Fields:** Soft-rounded text inputs with clear floating labels, high-contrast placeholder text, and error states communicated via distinct semantic coloring.
- **Cards:** Pure white elevated containers with soft ambient shadows, used to group service offerings, booking summaries, and promotional banners.
- **Service Banners:** High-impact hero carousels featuring edge-to-edge imagery overlaid with dark gradient protection for legible white typography.