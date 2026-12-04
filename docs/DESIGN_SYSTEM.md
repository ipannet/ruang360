# Design System

Direction: premium architectural real estate; modern, elegant, natural, comfortable, immersive, professional, minimal. Generous whitespace, strong hierarchy, architectural photography. The 3D house is the hero of the details page.

Avoid: gradients, neon, generic AI-dashboard look, glassmorphism, decorative or distracting animation.

## 1. Colour tokens
| Token | Hex | Use |
|---|---|---|
| `ivory` | #F5F4EF | Page background |
| `forest` | #29483F | Headings, secondary buttons (outline), selected states in viewer controls and the language switcher, key surfaces. Primary buttons use `brand` since the rebrand |
| `sage` | #A8B5A2 | Secondary surfaces, borders, selected states (non-text) |
| `sand` | #D5C7AE | Subtle panels, dividers, badges |
| `charcoal` | #263D35 | Body text, dark surfaces |
| `brand` | #E8B931 | Brand accent (UmarAhsan Legacy Hartanah yellow): primary button fill, brand mark. Fill only, always with charcoal text |

Derived tokens (implemented in `src/app/globals.css`): `paper` #FBFAF6 (card surface), `forest-hover` #1F3830, `muted` #4F625A (secondary text), `line` #D9D5C8 (borders), `error` #9B3B2E, `brand-hover` #D4A21C. Focus ring is a 2px forest outline with 3px offset.

Measured contrast (`node scripts/contrast.mjs`, WCAG 2.x):
| Pair | Ratio | Result |
|---|---|---|
| charcoal on ivory | 10.59 | AAA |
| charcoal on paper | 11.16 | AAA |
| muted on ivory | 5.91 | AA |
| muted on paper | 6.23 | AA |
| forest on ivory | 9.11 | AAA |
| ivory on forest (buttons) | 9.11 | AAA |
| ivory on forest-hover | 11.44 | AAA |
| ivory on charcoal (footer) | 10.59 | AAA |
| charcoal on sage | 5.44 | AA |
| charcoal on sand | 7.00 | AAA |
| forest on sand | 6.02 | AA |
| error on ivory | 6.23 | AA |
| charcoal on brand (primary buttons) | 6.34 | AA |
| charcoal on brand-hover | 4.99 | AA |
| **brand on ivory** | 1.67 | **fails**: fills only, never text or thin lines on light backgrounds |
| **sage on ivory** | 1.95 | **fails**: fills and borders only, never text |
| **sand on ivory** | 1.51 | **fails**: surfaces only, never text |

Note: sand at 50-60% opacity is used as a panel background; text on it was not separately measured and is charcoal or muted (muted on sand/50 should be re-checked in M8).

## 2. Typography
- Page and section titles: **Instrument Serif** (regular 400 and italic only, never bold; `font-display` utility), added in the 2026-12-05 redesign. Small UI headings: **Manrope** (600–700). Body/UI: **Inter** (400–600). All loaded via `next/font` (self-hosted, no layout shift). The current design record is [DESIGN.md](../DESIGN.md).
- Scale (modular, ~1.25): 14 / 16 / 18 / 20 / 25 / 31 / 39 / 49. Body 16–18px, line-height 1.6; headings 1.15–1.25.
- Prices and key figures use tabular numbers.
- Max line length ~70ch.

## 3. Spacing, layout, shape
- 4px base unit; section spacing 64–120px desktop, 40–64px mobile.
- Container max 1280px; 12-column grid desktop, 4 on mobile.
- Radius: 4px inputs/buttons, 8px cards. Square-ish, architectural.
- Elevation: borders first, at most one very soft shadow for floating viewer controls.

## 4. Components (M2 primitives)
Button (primary, secondary, ghost; rest/hover/active/focus/disabled/loading), Badge (availability, **Sample**), Input/Select/Textarea, Tabs, Dialog, Card (PropertyCard), FactGrid (beds, baths, areas), Gallery, Header/Footer.
All components share radius, border, spacing and focus treatment.

### Sample badge
Every sample property card, details page and viewer shows "Sample — illustrative, not a real property" in a visible badge. Not dismissible.

## 5. Viewer UI rules
- Controls sit in a toolbar over or beside the canvas; minimum touch target 44×44px.
- Each control: label or accessible name, active state (`aria-pressed`), and a real store action. No decorative buttons.
- Required controls (M3+): reset camera, roof toggle, floor selector, interior/exterior, room list; later: dollhouse, walls, floor plan, tour, walkthrough.
- Loading: determinate progress if available, otherwise a calm spinner and poster image. Error state states what failed and offers retry and "View photos".
- Canvas background: ivory-to-sand flat tone matching the page; no gradients.
- Room colours: sage for selection highlight; forest for selected outline.

## 6. Motion
- Page and UI transitions: 150–250ms, ease-out, opacity/translate only.
- Camera transitions: 600–1000ms damped, cancellable by user input.
- Respect `prefers-reduced-motion` (instant camera jumps, no entrance animations).
- Use Motion only where it aids understanding (panels, tab changes), not as decoration.

## 7. Accessibility
- WCAG 2.2 AA: contrast, visible focus (2px forest ring with offset), keyboard operation for every control, semantic landmarks and headings.
- Viewer is not the only way to get information: facts, rooms list, floor plans and photos exist as normal content.
- Alt text for every photo; `aria-live` for room selection and loading changes.
- Keyboard camera control for the viewer (arrow keys orbit, +/− zoom) from M3.

## 8. Imagery
Architectural photography with natural light; consistent aspect ratios (16:10 hero, 4:3 cards); `next/image` with explicit sizes. Placeholder imagery is labelled as placeholder until real photos exist.

## 9. Responsive breakpoints
Mobile 375–639 · Tablet 640–1023 · Desktop 1024+. On mobile the viewer is full-width with a bottom control sheet; on desktop it is the hero with a side panel.
