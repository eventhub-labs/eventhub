// English month names like the rest of the UI, in the user's own time zone.
const monthAndYear = new Intl.DateTimeFormat("en-GB", {
  month: "long",
  year: "numeric",
});

/** "December 2026" for the account's creation time, or null if it can't be read. */
export function formatMemberSince(createdAt: string): string | null {
  // The backend sends microseconds (".738927Z"). JS's date format defines
  // exactly three fraction digits; anything else is up to each browser.
  const date = new Date(createdAt.replace(/(\.\d{3})\d+/, "$1"));
  if (Number.isNaN(date.getTime())) return null;
  return monthAndYear.format(date);
}
