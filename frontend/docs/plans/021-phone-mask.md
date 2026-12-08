# 021 — Phone number mask

## Goal

The profile's Phone field shapes what's typed or pasted into a valid number:
it always starts with "+", drops anything that isn't a digit, stops at 15
digits and groups the digits by country (`+48 123 456 789`). The backend still
gets only `+` and digits (`^\+[1-9]\d{7,14}$`, `ModifyProfileRequestDTO.java`).

## Decisions

- **Q1 → B:** `libphonenumber-js` (default `min` metadata, ~80 kB before
  compression per its docs) and its `AsYouType` formatter. Loaded with the
  `/profile` page only (lazy route).
- The cursor stays after the same digit after each change (digits are counted,
  not characters). Backspace right after a space moves past the space.
- Over 15 digits the number is cut at 15.
- An empty field stays empty (no default country code).
- Placeholder `+48 512 345 678` instead of the planned `+48 123 456 789`: the
  library formats `+48123456789` as a Kraków landline (`+48 12 345 67 89`), so
  the placeholder uses a number the mask really shows that way.
- Measured cost: the ProfilePage chunk grew from 217.9 to 359.0 kB
  (67.7 → 102.2 kB gzip); the main bundle is unchanged.
- Validation stays the backend's regex; the library's stricter per-country
  checks aren't used, so nothing the backend accepts is refused.

## Files

| Action | Path | Reason |
| --- | --- | --- |
| create | `src/lib/phone-format.ts` + test | format a typed value, keep the cursor, strip to `+digits` |
| create | `src/components/PhoneInput.tsx` | `GlassInput` that formats while typing / pasting |
| modify | `src/features/profile/components/PersonalInfoCard.tsx` | uses `PhoneInput`; placeholder `+48 123 456 789` |
| modify | `src/features/profile/profile-schema.ts` + test | spaces removed before the regex check |
| modify | `src/features/profile/profile-mappers.ts` + test | saved phone shown grouped |
| modify | `package.json`, `pnpm-lock.yaml` | `libphonenumber-js` |
| modify | `project.md` | §4 stack row, §10 decision |
