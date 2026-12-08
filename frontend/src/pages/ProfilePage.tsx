import { useLoaderData } from "react-router";

import { DeleteAccountCard } from "@/features/profile/components/DeleteAccountCard";
import { PasswordCard } from "@/features/profile/components/PasswordCard";
import { PersonalInfoSection } from "@/features/profile/components/PersonalInfoSection";
import { ProfileHeader } from "@/features/profile/components/ProfileHeader";
import type { profileLoader } from "@/features/profile/profile-loader";
import { useSession } from "@/hooks/useSession";

// The page title comes from the route handle.
export function ProfilePage() {
  const session = useSession();
  // Still pending when the page first shows; see profileLoader.
  const { profile } = useLoaderData<typeof profileLoader>();

  // ProtectedLayout doesn't render the page without a session; this only narrows the type.
  if (!session) return null;

  const { user } = session;

  return (
    <div className="flex flex-col gap-4">
      <ProfileHeader user={user} profile={profile} />
      {/* Side by side only from `xl`: next to the sidebar, narrower screens
          leave too little room for the two-column fields. */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
        <PersonalInfoSection user={user} profile={profile} />
        <div className="flex flex-col gap-4">
          <PasswordCard username={user.username} />
          <DeleteAccountCard />
        </div>
      </div>
    </div>
  );
}
