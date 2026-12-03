# 001 — Welcome page

Status: approved 2026-12-03

## Goal

Build the `/` route following `docs/design/references/welcome-page.png`. The page has:

- a glass header (logo, Log in, Sign up)
- a hero: badge, headline, text, two buttons, and an example event card
- an "Everything your event needs" feature grid: 3 cards plus 1 wide card
- a footer
- a blurred gradient background

Structure follows the reference; visual details may differ.

## Decisions

- Buttons that navigate are router `<Link>`s styled with `GlassSurface` (`GlassLinkButton`), not `GlassButton` + `navigate()`, so they behave as real links.
- Only Log in / Sign up links for now; there are no auth or dashboard routes yet.
- Font stays Figtree, which the scaffold already uses. `project.md` is updated to match.
- Glass components: `GlassSurface` (header, badges, vote tiles), `GlassCard` (event card, feature cards).
- No new npm dependencies. `glass-card` was added from the glass registry, and the CLI was told not to overwrite `glass.tsx` / `glass-motion.ts`.

## Files

- `src/components/ui/glass-card.tsx` — added by the CLI
- `src/components/GlassLinkButton.tsx` — router link styled as a glass/solid button
- `src/components/GlowBackground.tsx` — fixed blurred gradient blobs (reusable for dashboard)
- `src/features/welcome/components/WelcomeHeader.tsx`
- `src/features/welcome/components/HeroSection.tsx`
- `src/features/welcome/components/EventPreviewCard.tsx`
- `src/features/welcome/components/FeaturesSection.tsx`
- `src/features/welcome/components/WelcomeFooter.tsx`
- `src/pages/WelcomePage.tsx` — puts the sections together
- `project.md` — font: Inter → Figtree

## Verify

- `/` in Chrome matches the reference layout, and the glass blurs the background.
- Log in → `/login`, Sign up / Create free account → `/register`, I already have an account → `/login`.
- Keyboard: every link shows a focus ring.
- A narrow window stacks the hero and the grid.
