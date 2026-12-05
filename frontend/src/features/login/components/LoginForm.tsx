import { Link } from "react-router";

import { FormError } from "@/components/FormError";
import { FormField } from "@/components/FormField";
import { FormNotice } from "@/components/FormNotice";
import { PasswordInput } from "@/components/PasswordInput";
import { GlassButton } from "@/components/ui/glass-button";
import {
  GlassCard,
  GlassCardDescription,
  GlassCardHeader,
} from "@/components/ui/glass-card";
import { GlassInput } from "@/components/ui/glass-input";
import { useLoginForm } from "@/features/login/hooks/useLoginForm";

interface LoginFormProps {
  /** Why the user was sent to log in (session ended, login required). */
  notice?: string;
}

export function LoginForm({ notice }: LoginFormProps) {
  const { form, onSubmit } = useLoginForm();
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;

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

        <FormNotice message={notice} />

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

        <FormError message={errors.root?.server?.message} />

        <GlassButton
          type="submit"
          variant="solid"
          disabled={isSubmitting}
          className="mt-2 w-full"
        >
          {isSubmitting ? "Logging in…" : "Log in"}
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
