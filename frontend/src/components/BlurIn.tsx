import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface BlurInProps {
  children: ReactNode;
  /** Start slightly later, for content that should follow the first block. */
  delayed?: boolean;
  className?: string;
}

// Page-enter effect that keeps glass working during the animation: see the
// blur-in notes in index.css for why the content isn't filtered directly.
export function BlurIn({ children, delayed = false, className }: BlurInProps) {
  return (
    <div
      className={cn(
        // `isolate` keeps the veil's z-index local so it can't cover the sticky header.
        "relative isolate motion-safe:animate-blur-in-content",
        delayed && "[--blur-in-delay:120ms]",
        className,
      )}
    >
      {children}
      {/* Larger than the content so card shadows and edges are blurred too. The 3rem
          radius is the cards' 1.5rem radius plus the 1.5rem inset, so the veil's
          corners follow the card corners. The mask fades the blur out across the
          1.5rem inset only (fade width = inset), so the content itself is fully
          blurred right to its edges while the veil has no visible border. A mask
          is safe here: it only affects the veil's own descendants, and it has none.
          The inset isn't larger because it would overflow the page's 1.5rem side
          padding on small screens and cause horizontal scrolling. */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-6 z-10 rounded-[3rem] mask-x-from-[calc(100%-1.5rem)] mask-y-from-[calc(100%-1.5rem)] motion-safe:animate-blur-in-veil"
      />
    </div>
  );
}
