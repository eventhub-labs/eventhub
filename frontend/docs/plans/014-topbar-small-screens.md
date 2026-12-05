# 014 — Top bar on small screens

## Goal

On phones the page title is never squeezed out of the top bar.

## Decisions

- **Q1 → A:** below `sm` (640 px) the top bar keeps only the menu button, the
  title and the avatar. "New event" moves into the drawer as a full-width
  button under the logo, "Notifications" becomes a row above Settings. Both
  places use the same `sm` breakpoint, so each control is always in exactly one
  of them. Rejected: smaller buttons (needs a `glass-button.tsx` edit and the
  title still only gets ~90 px at 320 px).
- **Q2:** from 768 px the title and the search field share the free space; the
  search shrinks first (20rem basis, 10rem minimum), then the title truncates.
- `NewEventButton` is one component for both places, so wiring up event
  creation later is a single change.
- Search stays hidden below `md` as before (still a placeholder).

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/features/dashboard/components/NewEventButton.tsx` | shared placeholder button |
| modify | `src/features/dashboard/components/DashboardTopbar.tsx` | hide New event + bell below `sm`; search shrinks before the title |
| modify | `src/features/dashboard/components/SidebarContent.tsx` | `showTopbarActions` prop |
| modify | `src/features/dashboard/nav-items.ts` | `notificationsNavItem` |
| modify | `src/features/dashboard/components/DashboardLayout.tsx` | drawer passes `showTopbarActions` |

## Backend

None.
