import { useEffect, useRef, type ReactNode } from "react";

import { Dialog, DialogContent } from "@/components/ui/glass-dialog";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface ModalDialogProps {
  open: boolean;
  /** Escape and a click on the scrim ask to close. */
  onOpenChange: (open: boolean) => void;
  /** Id of the dialog's title. */
  labelledBy: string;
  describedBy?: string;
  /** Classes for the panel, e.g. its max width. */
  className?: string;
  children: ReactNode;
}

// glass-dialog only draws the dialog. This adds what a modal needs for
// keyboard and screen reader users: focus moves in when it opens and back to
// the opener when it closes, and the app behind it is inert, so Tab and
// screen readers stay in the dialog (it's portalled to <body>, outside #root).
export function ModalDialog({
  open,
  onOpenChange,
  labelledBy,
  describedBy,
  className,
  children,
}: ModalDialogProps) {
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const opener =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const root = document.getElementById("root");
    if (root) root.inert = true;

    // An `autoFocus` element inside has already taken focus; otherwise the first focusable one.
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) {
      panel.querySelector<HTMLElement>(FOCUSABLE)?.focus();
    }

    return () => {
      // Un-inert first: an element inside an inert tree can't take focus.
      if (root) root.inert = false;
      opener?.focus();
    };
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        ref={panelRef}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className={className}
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
