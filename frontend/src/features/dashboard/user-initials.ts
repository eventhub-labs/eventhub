import type { SessionUser } from "@/types/auth";

type UserNames = Pick<SessionUser, "name" | "surname" | "username">;

function firstLetter(value: string | null): string {
  const trimmed = value?.trim();
  if (!trimmed) return "";
  // Array.from splits by code point, so a name starting with a character
  // outside the BMP isn't cut in half.
  return Array.from(trimmed)[0] ?? "";
}

/** Avatar initials: from name and/or surname when set, otherwise from the username. */
export function getInitials({ name, surname, username }: UserNames): string {
  const fromNames = firstLetter(name) + firstLetter(surname);
  return (fromNames || firstLetter(username)).toLocaleUpperCase();
}
