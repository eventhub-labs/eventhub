import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { GlassButton } from "@/components/ui/glass-button";

interface NewEventButtonProps {
  className?: string;
}

// Placeholder until events can be created. Shared by the top bar and the
// drawer, which shows it on phones instead of the top bar.
export function NewEventButton({ className }: NewEventButtonProps) {
  return (
    <GlassButton variant="solid" size="sm" disabled className={className}>
      <span className="flex items-center gap-1.5">
        <HugeiconsIcon icon={Add01Icon} size={16} aria-hidden />
        New event
        <span className="sr-only"> (coming soon)</span>
      </span>
    </GlassButton>
  );
}
