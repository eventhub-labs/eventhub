import { GlowBackground } from "@/components/GlowBackground";
import { LogoutButton } from "@/features/auth/components/LogoutButton";
import { useSession } from "@/hooks/useSession";

// Placeholder until the dashboard task; shows the session user so sign-up can be checked end to end.
export function DashboardPage() {
  const session = useSession();

  return (
    <div className="relative isolate min-h-svh px-6">
      <GlowBackground />
      <main className="mx-auto flex min-h-svh max-w-6xl flex-col justify-center gap-4 py-12 text-white">
        <h1 className="text-5xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-lg text-white/70">
          Signed in as{" "}
          <span className="font-semibold text-white">
            {session?.user.username}
          </span>
        </p>
        <p className="text-white/60">Your events will show up here.</p>
        <div className="mt-4">
          <LogoutButton />
        </div>
      </main>
    </div>
  );
}
