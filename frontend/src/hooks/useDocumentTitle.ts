import { useEffect } from "react";

/**
 * Shows `title` in the browser tab while the calling component is mounted; the
 * previous title (from index.html) comes back when it unmounts. `null` leaves
 * the tab title as it is.
 *
 * Not React 19's `<title>`: React expects only one title at a time, and the
 * static one in index.html would be a second.
 */
export function useDocumentTitle(title: string | null) {
  useEffect(() => {
    if (title === null) return;
    const previous = document.title;
    document.title = title;
    return () => {
      document.title = previous;
    };
  }, [title]);
}
