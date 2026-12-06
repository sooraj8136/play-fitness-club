# Project memory

## Product intent & audience

- PLAY Fitness Club: premium gym single-page marketing site.
- Audience: prospective gym members seeking personal training, programs, and memberships.
- Goal: drive sign-ups, session bookings, and contact submissions.

## Brand personality & voice

- Bold, energetic, premium, high-impact fitness brand.
- Copy is short, punchy, motivational; uppercase headlines; action-oriented CTAs with arrow icons.
- Tagline "MOVE DIFFERENT" in navbar; hero headline "TRAIN HARD PLAY DIFFERENT" (one word yellow).
- Tagline "THE PLACE FOR STRONGER BODIES AND LASTING RESULTS" was removed by user request — must stay removed.

## Visual design & UX direction

- Palette: #0A0A0A backgrounds, white text, yellow accent #FFD400, muted grey #9A9A9A.
- Typography: condensed bold uppercase display font (Bebas Neue/Anton/Oswald class) for headlines; body Inter/Poppins; wide letter-spacing on small uppercase labels.
- Hero (desktop 1024px+): 100vh, radial yellow glow behind athlete, giant stacked headline layered BEHIND transparent-PNG athlete cutout (signature depth effect); bottom-left paragraph, right member badge (3 overlapping avatars, "1K+ MEMBERS TRAIN WITH US"), bottom-right yellow pill CTA "BECOME A MEMBER"; desktop layout frozen — do not alter.
- Responsive hero rules (user-mandated): nothing may be hidden, removed, or conditionally rendered below 1024px — only resize/reposition/stack. No `display:none`/`hidden` on any hero element at any width.
  - Headline: `clamp(3rem, 16vw, 9rem)`, line-height 0.9, left-aligned, 20px side padding (16px at 320px); "DIFFERENT" fits one line at all widths.
  - Athlete: absolute, anchored bottom-right; ~50% width at 320–374px, ~55% at 375–639px, ~50% tablet; object-fit contain, fully on-screen, z-index 20 over headline (z-index 10), overlapping only last letters; bottom edge meets divider line with 30px black-to-transparent gradient. Note: source PNG has a wide transparent canvas — scale by hero height, not image width, so the visible figure stays readable.
  - Hero min-height 100svh; headline+athlete share one relative container; `overflow-x: hidden` on hero.
  - Bottom stack order: paragraph → static (non-animated) single-row member badge → one clean full-width BECOME A MEMBER pill (~52px tall, single button — avoid duplicated wrapper/absolute overlap); 20px side padding, 16px gap, 24px padding-bottom.
  - Navbar mobile: logo ~90px at 320px, MENU + hamburger with 16–20px padding, full-screen overlay menu with stacked links and yellow JOIN NOW button.
  - Verified target widths: 320, 375, 414, 640, 768, 1024, 1280, 1536 — no cutoffs, overlaps, or horizontal scroll.
- Buttons: fully rounded pills, yellow bg with black text, arrow icon, hover scale-up + glow.
- Other sections: rounded 16–24px cards, dark gradient overlays, scroll reveals, vertical rotated labels on accordion cards, masonry gallery, testimonial slider, 3-tier membership cards.
- Icons from lucide-react; `@/` alias imports; placeholder shown if images missing (logo `/images/logo.png`, trainer `/images/trainer.jpg`, athlete cutout).

## Decisions, constraints & rationale

- Vite + React + Tailwind; no extra packages beyond lucide-react; animations via CSS/Framer Motion-style without new deps.
- Responsive hero built as additive breakpoint overrides; desktop (1024px+) kept byte-identical.
- Athlete scaling lesson: the cutout image's transparent canvas caused it to shrink invisible-wide on small screens; fixed by sizing against hero height.
- CTA "doubled" appearance on mobile was a layout/overlap bug (duplicated wrapper/misplaced absolute element), fixed structurally, not by removal.
- All copy centralized in one editable data file.
- Contact form persists submissions to a private table.
- Production build and type checks pass; unused imports cleaned up.
- Stock-photo service unavailable; rely on supplied assets with dark treatments; avoid inventing image URLs.

## Open questions & assumptions

- Trainer name/bio and testimonial content are placeholders pending real copy.
- No live browser preview was available; 320–1536px breakpoints not visually verified — confirm on a real device.
- Contact submission storage backend details may need confirmation.
- Image files assumed present at documented paths; missing-file placeholder not visually verified.