# 013 — Dashboard layout (sidebar + top bar)

## Goal

A shared frame for signed-in pages, following
`docs/design/references/dashboard-layout.png`: a glass sidebar on the left and a
glass top bar above the content. `/dashboard` renders inside it with an empty
content area. On small screens the sidebar is hidden off the left edge and
opens as a drawer. A new `dashboard` background has less-blurred circles so the
glass panels' own blur shows more.

## Decisions

- **Q1:** below `lg` (1024 px) the sidebar is a left glass drawer
  (`glass-sheet`), opened by a menu button in the top bar; Escape, the scrim,
  the close button or picking a link closes it.
- **Q2:** the dashboard content area is empty.
- **Q3 → A:** items without a page or backend yet (My events, Invitations,
  Calendar, Tasks, Messages, Settings, search, New event, notifications) are
  shown disabled with "coming soon" for screen readers. No invitations badge or
  notification dot: the backend has no such endpoints.
- **Q4 → A:** avatar menu with `glass-dropdown-menu`: name + email, a link to
  the profile page, and "Log out". Permission given to fix its accessibility
  gaps inside the generated file (marked "EventHub addition"):
  - the closed menu is `inert` (hidden from screen readers and Tab);
  - opening it with the keyboard moves focus to the first item;
  - Escape, Tab and choosing an item return focus to the avatar button.
- **Profile page:** placeholder page at `/profile` (title "Profile"), inside the
  frame, linked from the avatar menu.
- **Initials:** first letters of name and/or surname if either is set,
  otherwise the first letter of the username.
- **Q5:** `LogoutButton` is deleted; Log out lives in the sidebar and the avatar
  menu. `useLogout` runs once in the layout, so a logout error shows in one
  place (under the top bar).
- The page title in the top bar comes from the route `handle` (`useMatches`).
- No avatar image: `GET /users/me/img` needs the Bearer header, so a plain
  `<img src>` can't load it.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| add (CLI) | `src/components/ui/glass-sheet.tsx` | mobile drawer |
| add (CLI) | `src/components/ui/glass-dropdown-menu.tsx` | avatar menu (+ a11y fixes) |
| create | `src/features/dashboard/components/DashboardLayout.tsx` | frame, drawer, logout error |
| create | `src/features/dashboard/components/SidebarContent.tsx` | logo, nav, Settings, Log out |
| create | `src/features/dashboard/components/SidebarNavItem.tsx` | active link / disabled item |
| create | `src/features/dashboard/components/DashboardTopbar.tsx` | menu button, title, actions |
| create | `src/features/dashboard/components/UserMenu.tsx` | avatar + dropdown |
| create | `src/features/dashboard/nav-items.ts` | nav list |
| create | `src/features/dashboard/user-initials.ts` + test | avatar initials |
| create | `src/features/dashboard/page-title.ts` + test | title from route `handle` |
| create | `src/pages/ProfilePage.tsx` | placeholder |
| modify | `src/components/GlowBackground.tsx` | `dashboard` variant |
| modify | `src/router.tsx` | layout route, `/profile`, titles, loader background |
| modify | `src/pages/DashboardPage.tsx` | empty content |
| delete | `src/features/auth/components/LogoutButton.tsx` | replaced |
| modify | `project.md` | §6 routes |

## Backend

No new endpoints. Log out: `POST /auth/logout`
(`auth/controller/AuthController.java`). User data from the session
(`auth/dto/LoginResponseDTO.java`, `RefreshResponseDTO.java`).
