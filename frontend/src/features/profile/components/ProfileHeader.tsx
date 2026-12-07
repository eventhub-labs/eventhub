import { Camera01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { GlassSurface } from "@/components/ui/glass";
import { getInitials } from "@/features/dashboard/user-initials";
import type { SessionUser } from "@/types/auth";

interface ProfileHeaderProps {
  user: SessionUser;
}

// Stands in for values the backend doesn't provide yet (join date, event
// counts); screen readers hear words instead of a dash.
const notAvailable = (
  <>
    <span aria-hidden>—</span>
    <span className="sr-only">not available yet</span>
  </>
);

const stats = ["Events organised", "Events joined"] as const;

export function ProfileHeader({ user }: ProfileHeaderProps) {
  const fullName = [user.name, user.surname]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(" ");

  return (
    <GlassSurface tint={0.45} radius={28} contentClassName="p-6">
      <section
        aria-labelledby="profile-heading"
        className="flex flex-wrap items-center gap-x-6 gap-y-5"
      >
        <div className="relative shrink-0">
          <span
            aria-hidden
            className="flex size-24 items-center justify-center rounded-full bg-indigo-500 text-3xl font-semibold shadow-[inset_0_1px_1px_rgb(255_255_255/0.4)] ring-4 ring-indigo-300/30"
          >
            {getInitials(user)}
          </span>
          {/* Uploading comes with the wiring task (PATCH /users/me/img). */}
          <button
            type="button"
            aria-label="Change profile photo"
            className="absolute -right-1 -bottom-1 flex size-9 items-center justify-center rounded-full bg-white text-neutral-900 shadow-lg shadow-black/30 outline-none transition hover:brightness-90 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-950"
          >
            <HugeiconsIcon icon={Camera01Icon} size={18} aria-hidden />
          </button>
        </div>
        <div className="min-w-0 flex-1 basis-64">
          <h2
            id="profile-heading"
            className="text-2xl font-semibold wrap-anywhere sm:text-3xl"
          >
            {fullName || user.username}
          </h2>
          <p className="mt-1 text-sm text-white/70 wrap-anywhere">
            @{user.username} · {user.email} · Member since {notAvailable}
          </p>
        </div>
        <div className="flex gap-3 max-sm:w-full flex-wrap">
          {stats.map((label) => (
            <GlassSurface
              key={label}
              tint={0.3}
              radius={16}
              className="min-w-36 max-sm:flex-1"
            >
              {/* Label first in the markup so screen readers announce it before
                  the value; shown below the value as in the design. */}
              <p className="flex flex-col-reverse px-4 py-3">
                <span className="text-xs text-white/70">{label}</span>
                <span className="text-2xl font-semibold">{notAvailable}</span>
              </p>
            </GlassSurface>
          ))}
        </div>
      </section>
    </GlassSurface>
  );
}
