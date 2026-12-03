import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link } from "react-router";

import { FormField } from "@/components/FormField";
import { PasswordInput } from "@/components/PasswordInput";
import { GlassButton } from "@/components/ui/glass-button";
import {
  GlassCard,
  GlassCardDescription,
  GlassCardHeader,
} from "@/components/ui/glass-card";
import { GlassInput } from "@/components/ui/glass-input";
import {
  loginSchema,
  type LoginFormValues,
} from "@/features/login/login-schema";

const defaultValues: LoginFormValues = {
  email: "",
  password: "",
};

export function LoginForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues,
    // Don't nag while the user is still typing a field for the first time.
    mode: "onTouched",
  });

  // Submission is wired to the backend in the auth task; for now only validation runs.
  const onSubmit = handleSubmit(() => {});

  return (
    <GlassCard tint={0.5} className="w-full rounded-3xl">
      <form
        noValidate
        onSubmit={onSubmit}
        className="flex flex-col gap-4 p-2 sm:p-3"
      >
        <GlassCardHeader className="mb-1">
          <h2 className="text-3xl font-semibold">Log in</h2>
          <GlassCardDescription className="text-white/70">
            Use the email you signed up with.
          </GlassCardDescription>
        </GlassCardHeader>

        <FormField id="login-email" label="Email" error={errors.email?.message}>
          {(control) => (
            <GlassInput
              {...control}
              {...register("email")}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
            />
          )}
        </FormField>

        <FormField
          id="login-password"
          label="Password"
          error={errors.password?.message}
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...register("password")}
              autoComplete="current-password"
              placeholder="Your password"
            />
          )}
        </FormField>

        <GlassButton type="submit" variant="solid" className="mt-2 w-full">
          Log in
        </GlassButton>

        <p className="text-center text-sm text-white/80">
          New to EventHub?{" "}
          <Link
            to="/register"
            className="rounded font-semibold text-white underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            Create an account
          </Link>
        </p>
      </form>
    </GlassCard>
  );
}
