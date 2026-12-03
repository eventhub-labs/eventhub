import { AuthHeader } from "@/components/AuthHeader";
import { GlowBackground } from "@/components/GlowBackground";
import { RegisterForm } from "@/features/register/components/RegisterForm";
import { RegisterIntro } from "@/features/register/components/RegisterIntro";

export function RegisterPage() {
  return (
    <div className="relative isolate min-h-svh px-6">
      <GlowBackground variant="auth" />
      <div className="mx-auto flex min-h-svh max-w-6xl flex-col gap-12 pt-8 pb-12">
        <AuthHeader />
        <main className="grid flex-1 items-center gap-12 lg:grid-cols-[minmax(0,1fr)_32rem] lg:gap-20">
          <RegisterIntro />
          <RegisterForm />
        </main>
      </div>
    </div>
  );
}
