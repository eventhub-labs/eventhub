import { Suspense } from "react";
import { Await } from "react-router";

import { formatMemberSince } from "@/features/profile/member-since";
import type { CurrentUserProfile } from "@/types/user";

interface MemberSinceProps {
  /** From profileLoader; resolves to null when the request failed. */
  profile: Promise<CurrentUserProfile | null>;
}

// The end of the header's meta line. It brings its own " · " separator, so
// the line ends cleanly when the date is left out (an account older than the
// field, or a failed request).
export function MemberSince({ profile }: MemberSinceProps) {
  return (
    <Suspense
      fallback={
        <>
          {" · Member since "}
          <span aria-hidden>—</span>
          <span className="sr-only">loading</span>
        </>
      }
    >
      <Await resolve={profile}>
        {(data) => {
          const createdAt = data?.created_at;
          const label = createdAt ? formatMemberSince(createdAt) : null;
          if (!createdAt || !label) return null;
          return (
            <>
              {" · Member since "}
              <time dateTime={createdAt}>{label}</time>
            </>
          );
        }}
      </Await>
    </Suspense>
  );
}
