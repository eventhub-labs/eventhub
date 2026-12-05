import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { GlassSurface } from "@/components/ui/glass";

interface FormNoticeProps {
  /** Information for the form that isn't an error, e.g. why the user was sent here. */
  message?: string;
}

// The neutral counterpart of FormError; indigo like the welcome page's badge.
export function FormNotice({ message }: FormNoticeProps) {
  if (!message) return null;

  return (
    <GlassSurface
      tint={0.3}
      tintColor="99,102,241"
      radius={16}
      className="text-indigo-100"
      contentClassName="flex items-start gap-2 px-4 py-3 text-sm font-medium"
    >
      <HugeiconsIcon
        icon={InformationCircleIcon}
        size={18}
        className="mt-px shrink-0"
        aria-hidden
      />
      <p role="status">{message}</p>
    </GlassSurface>
  );
}
