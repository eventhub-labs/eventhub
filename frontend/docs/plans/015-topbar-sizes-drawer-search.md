# 015 — Smaller top bar controls, search in the drawer

## Goal

Every top bar control is 40 px tall (the search field's height), "New event"
is smaller, and on small screens the search field moves into the drawer
instead of disappearing.

## Decisions

- **Q1 → A:** `glass-button.tsx` gets a `size` prop (EventHub addition, with
  permission): `"md"` = 48 px (default, so Login / Register are unchanged),
  `"sm"` = 40 px with smaller padding and text.
- **Q2:** "New event" uses `size="sm"` in both the top bar and the drawer
  (one component, `NewEventButton`).
- **Q3:** drawer order: logo, search (below `md`), New event (below `sm`),
  navigation. Each control is always in exactly one place:
  search — top bar from `md`, drawer below; New event and notifications — top
  bar from `sm`, drawer below.
- `EventSearch` is one placeholder field for both places, like `NewEventButton`.
- The avatar button loses its vertical padding, so its 40 px avatar is the
  button's height.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| modify | `src/components/ui/glass-button.tsx` | `size: "md" \| "sm"` |
| create | `src/features/dashboard/components/EventSearch.tsx` | shared placeholder search |
| modify | `src/features/dashboard/components/NewEventButton.tsx` | `size="sm"` |
| modify | `src/features/dashboard/components/DashboardTopbar.tsx` | 40 px controls, `EventSearch` |
| modify | `src/features/dashboard/components/UserMenu.tsx` | 40 px trigger |
| modify | `src/features/dashboard/components/SidebarContent.tsx` | search in the drawer below `md` |

## Backend

None.
