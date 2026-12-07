import { DeleteAccountCard } from "@/features/profile/components/DeleteAccountCard";
import { PasswordCard } from "@/features/profile/components/PasswordCard";
import { PersonalInfoCard } from "@/features/profile/components/PersonalInfoCard";
import { ProfileHeader } from "@/features/profile/components/ProfileHeader";
import { useSession } from "@/hooks/useSession";

// The page title comes from the route handle.
export function ProfilePage() {
  const session = useSession();

  // ProtectedLayout doesn't render the page without a session; this only narrows the type.
  if (!session) return null;

  const { user } = session;

  return (
    <div className="flex flex-col gap-4">
      <ProfileHeader user={user} />
      {/* Side by side only from `xl`: next to the sidebar, narrower screens
          leave too little room for the two-column fields. */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,4fr)_minmax(0,3fr)]">
        <PersonalInfoCard user={user} />
        <div className="flex flex-col gap-4">
          <PasswordCard />
          <DeleteAccountCard />
        </div>
      </div>
    </div>
  );
}
