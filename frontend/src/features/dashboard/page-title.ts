/** Route `handle` for pages inside the dashboard frame; the top bar shows `title`. */
export interface PageHandle {
  title: string;
}

function isPageHandle(handle: unknown): handle is PageHandle {
  return (
    typeof handle === "object" &&
    handle !== null &&
    "title" in handle &&
    typeof handle.title === "string"
  );
}

/** Title of the deepest matched route that sets one, so a nested page can override its parent. */
export function findPageTitle(matches: readonly { handle: unknown }[]): string | null {
  const handle = matches.map((match) => match.handle).findLast(isPageHandle);
  return handle?.title ?? null;
}
