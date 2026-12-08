import { Suspense } from "react";
import { Await, useRevalidator } from "react-router";

import { GlassButton } from "@/components/ui/glass-button";
import { PersonalInfoCard } from "@/features/profile/components/PersonalInfoCard";
import type { SessionUser } from "@/types/auth";
import type { CurrentUserProfile } from "@/types/user";

interface PersonalInfoSectionProps {
  user: SessionUser;
  /** From profileLoader; resolves to null when the request failed. */
  profile: Promise<CurrentUserProfile | null>;
}

// Phone and About you come from GET /users/me, which answers after the page
// shows. Until then the card is disabled: filling the fields in later could
// overwrite what the user had started typing, and once saving is wired, a
// form with wrongly empty fields would erase them on Save.
export function PersonalInfoSection({ user, profile }: PersonalInfoSectionProps) {
  const revalidator = useRevalidator();
  const isRetrying = revalidator.state !== "idle";

  return (
    <Suspense
      fallback={
        <PersonalInfoCard
          user={user}
          profile={null}
          status={
            <p role="status" className="text-sm text-white/60">
              Loading your details…
            </p>
          }
        />
      }
    >
      <Await resolve={profile}>
        {(data) =>
          data ? (
            // The keys make "Try again" mount a fresh card, so the form starts
            // from the loaded values instead of the failed card's empty ones.
            <PersonalInfoCard key="loaded" user={user} profile={data} />
          ) : (
            <PersonalInfoCard
              key="failed"
              user={user}
              profile={null}
              status={
                <div className="flex flex-wrap items-center gap-3">
                  <p role="alert" className="text-sm font-medium text-rose-300">
                    Couldn&apos;t load your details.
                  </p>
                  <GlassButton
                    variant="capsule"
                    size="sm"
                    // Re-runs profileLoader, which fetches GET /users/me again.
                    onClick={() => void revalidator.revalidate()}
                    disabled={isRetrying}
                    className="focus-visible:ring-2 focus-visible:ring-white/70"
                  >
                    {isRetrying ? "Trying…" : "Try again"}
                  </GlassButton>
                </div>
              }
            />
          )
        }
      </Await>
    </Suspense>
  );
}
