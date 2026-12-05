import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { GlassInput } from "@/components/ui/glass-input";

interface EventSearchProps {
  className?: string;
}

// Placeholder until event search exists. Shared by the top bar and the drawer,
// which shows it on small screens instead of the top bar.
export function EventSearch({ className }: EventSearchProps) {
  return (
    <GlassInput
      type="search"
      disabled
      aria-label="Search events (coming soon)"
      placeholder="Search events"
      // The input's default ~20-character width would overflow a narrowed field.
      size={1}
      icon={<HugeiconsIcon icon={Search01Icon} size={18} aria-hidden />}
      className={className}
    />
  );
}
