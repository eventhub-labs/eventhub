import { ViewIcon, ViewOffSlashIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState, type ComponentProps } from "react";

import { GlassInput } from "@/components/ui/glass-input";
import { cn } from "@/lib/utils";

type PasswordInputProps = Omit<ComponentProps<typeof GlassInput>, "type">;

export function PasswordInput({ className, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {/* GlassInput has no trailing slot, so reserve space for the toggle on the inner <input>. */}
      <GlassInput
        type={visible ? "text" : "password"}
        className={cn("[&_input]:pr-8", className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-1 text-white/60 outline-none transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
      >
        <HugeiconsIcon
          icon={visible ? ViewOffSlashIcon : ViewIcon}
          size={18}
          aria-hidden
        />
      </button>
    </div>
  );
}
