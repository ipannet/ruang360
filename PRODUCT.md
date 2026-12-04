# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Home buyers in Malaysia, mostly first-time buyers (for example affordable "Rumah Mampu Milik" projects such as Kedah 855 in Sungai Petani). They usually arrive **on a phone**, from a link to **one property** that the agent shared in WhatsApp or Facebook. Their job: understand a house (layout, rooms, how it feels inside) before deciding whether to ask the agent or arrange a viewing. They read Bahasa Malaysia or English.

The agent, UmarAhsan, is the site owner: he shares property links and answers enquiries in WhatsApp.

## Product Purpose
Let clients **see a house in 3D** before visiting: turn the model, open it floor by floor (dollhouse), walk through it in first person, follow a guided tour, read the floor plan. Questions and viewings are arranged in WhatsApp; the site only opens the agent's chat with a short message about the property. Success: a client who opens a shared link understands the home and taps WhatsApp to ask about it.

## Positioning
A property page where the house itself is explorable in 3D (Ruang360), on an ordinary phone, from a WhatsApp link, without an app or sign-up. Most listings in this market are a photo gallery and a phone number.

## Operating Context
- Shared links in WhatsApp and Facebook land on a property page; the home page is secondary.
- Phone first (375–430 px wide), Malaysian mobile networks; desktop also supported.
- English and Bahasa Malaysia at `/en` and `/ms`.
- Enquiries happen in WhatsApp (`wa.me/60175821684`), never through forms on the site.

## Capabilities and Constraints
- Next.js 16, Tailwind 4, next-intl; 3D with three.js / React Three Fiber, lazy-loaded only where a model exists.
- Property information must stay complete and usable without the 3D viewer and without JavaScript.
- Every interactive control does a real thing; no decorative buttons.
- Sample listings and the procedural model are illustrative and must always carry a visible "Sample / illustrative" label; unverified measurements show "Indicative".
- No loan eligibility claims, no financial documents, no personal data collected.
- Brand: site brand **UmarAhsan Legacy Hartanah**; **Ruang360** is the name of the 3D feature.
- Open: the agent's REN number and registered agency firm (required before public launch); permission from the developer to publish Kedah 855 material.

## Brand Commitments
- Names: UmarAhsan Legacy Hartanah (brand), UmarAhsan (agent), Ruang360 (3D feature).
- Brand yellow #E8B931 from the agent's poster, used as a fill with dark text (it fails as text on light backgrounds).
- Text wordmark only; no logo file exists.
- Design references chosen by the user (2026-12-04, videos in the local, uncommitted `video reference/` folder): editorial serif/italic headlines; a full-screen room-by-room story with a mini floor plan; a price and WhatsApp card that stays on screen; a floating "Ruang360" 3D button; a facts row; room cards. Ideas only, not copies of those sites. Cinematic scroll intro and a time-of-day light dial wait for real renders.

## Evidence on Hand
- Real: agent name and phone/WhatsApp; Kedah 855 sales kit and e-flyer (local, "internal use only" until the developer agrees); the procedural 3D sample terrace house with floor plan, hotspots, tour and walkthrough.
- Absent, never to be invented: real property photos or renders on the site, a logo, testimonials, sales figures, awards, the REN number.

## Product Principles
1. The house is the hero: the 3D model and the rooms lead, everything else supports them.
2. One tap to the agent: WhatsApp is always within reach, with the property already named.
3. Honest by default: sample, illustrative and unverified content is labelled; nothing is claimed that is not true.
4. Works on the phone it is opened on: fast first view, 3D only on demand, full information without it.

## Accessibility & Inclusion
WCAG 2.2 AA: contrast, visible focus, keyboard operation for every control, reduced-motion support, text alternatives; the 3D viewer is never the only way to get information. Bilingual EN/BM.
