import { FormError } from "@/components/FormError";
import { GlassButton } from "@/components/ui/glass-button";
import { useLogout } from "@/features/auth/hooks/useLogout";

export function LogoutButton() {
  const { logout, isPending, error } = useLogout();

  return (
    <div className="flex flex-col items-start gap-2">
      <GlassButton variant="capsule" onClick={logout} disabled={isPending}>
        {isPending ? "Logging out…" : "Log out"}
      </GlassButton>
      <FormError message={error ?? undefined} />
    </div>
  );
}
