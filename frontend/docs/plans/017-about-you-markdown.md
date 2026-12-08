# 017 — "About you" markdown field (part 2 of 2)

## Goal

Add "About you (optional)" under Phone in the profile's Personal information
card, full width: a markdown editor with Write / Preview tabs, a formatting
toolbar (+ Ctrl+B / Ctrl+I) and a character counter. UI only like part 1
(`016-profile-page-ui.md`): starts empty (no backend field yet), Cancel clears
it, nothing is saved.

## Decisions

- **Q1 → A:** `react-markdown` + `remark-gfm` for rendering, our own glass
  editor. Raw HTML renders as text and unsafe URLs (`javascript:`) are dropped —
  both library defaults. Not `@uiw/react-md-editor` (own CSS + GitHub theme,
  Prism) nor a WYSIWYG editor (Tiptap / MDXEditor).
- **Q2 → A:** preview styled per element through `react-markdown`'s
  `components` map with Tailwind classes; no `@tailwindcss/typography`.
- **Q3:** bold, italic, strikethrough, headings, bulleted / numbered / task
  lists, quotes, inline code + code blocks, tables, horizontal rules, links
  (new tab, `rel="noopener noreferrer nofollow ugc"`). No images (alt text
  instead): a third-party image would tell its server the IP of every viewer.
  Headings shift down two levels (`#` → `h3` …) so user text can't break the
  page outline (`h1` page title, `h2` card heading).
- **Q4:** 1000 characters, hard cap (`maxLength`) plus a `123 / 1000` counter.
  JS `.length`, `maxLength` and Java's `@Size` all count UTF-16 code units, so
  the backend limit can match exactly.
- **Q5:** toolbar: Bold, Italic, Strikethrough, Heading, Link, Bulleted list,
  Numbered list, Quote, Code. Each has a label and a tooltip with its shortcut;
  the row wraps on phones.
- `glass-tabs` lacks `role="tablist"`, id / `aria-controls` wiring and arrow
  keys; they're added from our side through props, the generated file stays
  untouched. Its `TabsContent` unmounts the inactive panel (would lose the
  textarea's undo history), so we render our own two panels.
- No glass textarea exists; `GlassTextarea` is a native `<textarea>` in a
  `GlassSurface`, styled like `GlassInput`.
- Toolbar edits go through `document.execCommand("insertText")` so Ctrl+Z
  undoes them; a direct value update is the fallback.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| add (CLI) | `src/components/ui/glass-tabs.tsx` | Write / Preview tabs |
| create | `src/components/GlassTextarea.tsx` | glass textarea |
| create | `src/components/MarkdownContent.tsx` | safe renderer + element styles |
| create | `src/components/MarkdownToolbar.tsx` | formatting buttons |
| create | `src/components/MarkdownEditor.tsx` | tabs, toolbar, textarea, counter |
| create | `src/hooks/useMarkdownEditor.ts` | editor logic (tab state, ids, shortcuts, applying edits); the editor passed ~150 lines |
| modify | `eslint.config.js` | `react-hooks/refs` off for `src/components/ui/**`: glass-tabs writes a ref during render (approved during implementation; file kept as upstream) |
| create | `src/lib/markdown-format.ts` + test | pure text + selection edits |
| modify | `src/features/profile/components/PersonalInfoCard.tsx` | About you field; Cancel clears it |
| modify | `package.json`, `pnpm-lock.yaml` | `react-markdown`, `remark-gfm` |
| modify | `project.md` | §4 Markdown row, §10 decision, §11 status |

## Backend

No requests. `ModifyProfileRequestDTO` and `FullProfileInfoResponseDTO`
(`backend/src/main/java/com/eventhub/eventapp/user/dto/`) have no `about`
field yet.
