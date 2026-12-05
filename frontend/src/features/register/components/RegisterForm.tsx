import { Link } from "react-router";

import { FormError } from "@/components/FormError";
import { FormField } from "@/components/FormField";
import { PasswordInput } from "@/components/PasswordInput";
import { GlassButton } from "@/components/ui/glass-button";
import {
  GlassCard,
  GlassCardDescription,
  GlassCardHeader,
} from "@/components/ui/glass-card";
import { GlassInput } from "@/components/ui/glass-input";
import { useRegisterForm } from "@/features/register/hooks/useRegisterForm";
import { PASSWORD_MIN_LENGTH } from "@/features/register/register-schema";

export function RegisterForm() {
  const { form, onSubmit } = useRegisterForm();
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
          <h2 id="register-heading" className="text-3xl font-semibold">
            Create account
          </h2>
          <GlassCardDescription className="text-white/70">
            It's free. No credit card needed.
          </GlassCardDescription>
        </GlassCardHeader>

        <FormField
          id="register-email"
          label="Email"
          error={errors.email?.message}
        >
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
          id="register-username"
          label="Username"
          error={errors.username?.message}
        >
          {(control) => (
            <GlassInput
              {...control}
              {...register("username")}
              autoComplete="username"
              placeholder="Your unique handle"
            />
          )}
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="register-name"
            label="Name"
            optional
            error={errors.name?.message}
          >
            {(control) => (
              <GlassInput
                {...control}
                {...register("name")}
                autoComplete="given-name"
                placeholder="How friends see you"
              />
            )}
          </FormField>

          <FormField
            id="register-surname"
            label="Surname"
            optional
            error={errors.surname?.message}
          >
            {(control) => (
              <GlassInput
                {...control}
                {...register("surname")}
                autoComplete="family-name"
                placeholder="Your last name"
              />
            )}
          </FormField>
        </div>

        <FormField
          id="register-password"
          label="Password"
          hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
          error={errors.password?.message}
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...register("password")}
              autoComplete="new-password"
              placeholder="Create a password"
            />
          )}
        </FormField>

        <FormField
          id="register-confirm-password"
          label="Confirm password"
          error={errors.confirmPassword?.message}
        >
          {(control) => (
            <PasswordInput
              {...control}
              {...register("confirmPassword")}
              autoComplete="new-password"
              placeholder="Repeat your password"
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
          {isSubmitting ? "Creating account…" : "Create account"}
        </GlassButton>

        <p className="text-center text-sm text-white/80">
          Already have an account?{" "}
          <Link
            to="/login"
            className="rounded font-semibold text-white underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            Log in
          </Link>
        </p>
      </form>
    </GlassCard>
  );
}
