---
name: UmarAhsan Legacy Hartanah (Ruang360)
description: A property brochure turned into a page, where the house can be explored in 3D and the agent is one tap away on WhatsApp.
colors:
  ivory: "#f5f4ef"
  paper: "#fbfaf6"
  forest: "#29483f"
  forest-hover: "#1f3830"
  sage: "#a8b5a2"
  sand: "#d5c7ae"
  charcoal: "#263d35"
  muted: "#4f625a"
  line: "#d9d5c8"
  error: "#9b3b2e"
  brand: "#e8b931"
  brand-hover: "#d4a21c"
typography:
  display:
    fontFamily: "Instrument Serif, Georgia, Times New Roman, serif"
    fontSize: "4.5rem"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Instrument Serif, Georgia, Times New Roman, serif"
    fontSize: "3rem"
    fontWeight: 400
    lineHeight: 1.2
  title:
    fontFamily: "Manrope, Inter, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Inter, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
rounded:
  control: "4px"
  card: "8px"
spacing:
  section: "5rem"
  block: "1.25rem"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.charcoal}"
    rounded: "{rounded.control}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.brand-hover}"
  button-secondary:
    backgroundColor: "{colors.ivory}"
    textColor: "{colors.forest}"
    rounded: "{rounded.control}"
    height: "44px"
  card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
    padding: "20px"
  closing-band:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.charcoal}"
---

# Design

Token source of truth: `src/app/globals.css` (`@theme`). Older detail and contrast figures: [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Product context: [PRODUCT.md](PRODUCT.md). Property page brief: `.impeccable/surfaces/`.

## Overview

A printed property brochure turned into a page: warm paper ground, a large editorial serif for names and section titles, thin ruled lines, numbered rooms, and the agent's yellow used only as a solid fill. The house leads (the 3D model and its rooms); the agent is always one tap away on WhatsApp. Calm, honest, no sales noise.

## Colors

- `ivory` page ground, `paper` cards and panels, `line` rules and borders.
- `forest` titles, secondary buttons, selected states. `charcoal` body text and the footer. `muted` secondary text (AA on ivory and paper).
- `brand` yellow is a **fill only**, always with charcoal text (6.3:1): primary buttons (WhatsApp), the brand mark, and the closing band on the property page. Never yellow text on a light ground.
- `sand` placeholder panels and muted badges.

## Typography

- **Display and section titles:** Instrument Serif, regular 400 only (never bold), with tight leading. Page titles `text-5xl`/`md:text-7xl`; section titles `text-4xl`/`md:text-5xl`.
- **Italic serif** for place names, floor names and secondary title parts ("Sample Garden, Shah Alam", "Ground floor", "· Ruang360").
- **Manrope** for small UI headings (viewer panels, cards' small headings). **Inter** for body, labels and numbers (`tabular-nums` for prices and counts).
- Titles use the `font-display` utility; the base `h1–h4` rule sits in `@layer base` so utilities override it.

## Layout

- Phone first (375–430 px). Container width from `Container`.
- Property page: one content column plus, from `lg`, a 19rem sticky aside. Sections are spaced `mt-20`.
- The enquiry bar (`EnquiryBar`) is one element: fixed to the bottom on phones (body gets bottom padding via `:has([data-enquiry-bar])`), a sticky card beside the content on desktop.
- The closing agent section is full-bleed yellow and meets the footer.

## Elevation & Depth

Flat. Depth comes from tone (ivory → paper) and 1px `line` borders. No shadows, gradients, glass or blur.

## Shapes

Radius 4px on controls, 8px on cards. Thin rules (`border-line`) divide facts and lists. Line icons are 1.4px strokes drawn in `FactIcon`.

## Components

- **KeyFacts:** bedrooms, bathrooms, floors and built-up area in one ruled row with line icons; area shows "Indicative" when not verified. The full list stays in `FactGrid`.
- **RoomStory:** rooms grouped by floor (italic serif floor name, room count), numbered cards with large serif names. With an odd count the first card spans both columns. "See in 3D" (`SeeInThreeD`) jumps to `#model` and selects the room through the `ruang360:select-room` event; without JS it still jumps to the 3D section.
- **EnquiryBar:** price, "Ruang360 3D" (to `#model`), WhatsApp. On phones the visible labels shorten to "3D" and "WhatsApp"; accessible names stay full.
- **Buttons:** `buttonStyles("primary" | "secondary" | "ghost")`, minimum height 44px.

## Do's and Don'ts

- Do label sample, illustrative and unverified content every time it appears.
- Do keep every control real; links that only scroll must land on the thing they name.
- Don't add eyebrow labels above titles, gradient text, side-stripe borders, glass, neon or decorative motion.
- Don't set Instrument Serif bold or use it for body text.
- Don't use yellow as text, and don't put a yellow button on the yellow band (the agent card inside is paper).
- Don't invent photos, renders, testimonials or figures; room cards take real photos only when they exist.
