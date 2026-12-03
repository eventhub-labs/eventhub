import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link } from "react-router";

import { FormField } from "@/components/FormField";
import { GlassActionButton } from "@/components/GlassActionButton";
import { PasswordInput } from "@/components/PasswordInput";
import { GlassCard, GlassCardDescription, GlassCardHeader } from "@/components/ui/glass-card";
import { GlassInput } from "@/components/ui/glass-input";
import {
  PASSWORD_MIN_LENGTH,
  registerSchema,
  type RegisterFormValues,
} from "@/features/register/register-schema";
import { cn } from "@/lib/utils";

const defaultValues: RegisterFormValues = {
  email: "",
  username: "",
  name: "",
  surname: "",
  password: "",
  confirmPassword: "",
};

// Applied to the GlassInput surface so an invalid field is visible without relying on colour alone.
const invalidClass = "ring-1 ring-rose-400/70";

export function RegisterForm() {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues,
    // Don't nag while the user is still typing a field for the first time.
    mode: "onTouched",
  });

  // Submission is wired to the backend in the auth task; for now only validation runs.
  const onSubmit = handleSubmit(() => {});

  return (
    <GlassCard tint={0.5} className="w-full rounded-3xl">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4 p-2 sm:p-3">
        <GlassCardHeader className="mb-1">
          <h2 id="register-heading" className="text-3xl font-semibold">
            Create account
          </h2>
          <GlassCardDescription className="text-white/70">
            It's free. No credit card needed.
          </GlassCardDescription>
        </GlassCardHeader>

        <FormField id="register-email" label="Email" error={errors.email?.message}>
          {(control) => (
            <GlassInput
              {...control}
              {...register("email")}
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              className={cn(errors.email && invalidClass)}
            />
          )}
        </FormField>

        <FormField id="register-username" label="Username" error={errors.username?.message}>
          {(control) => (
            <GlassInput
              {...control}
              {...register("username")}
              autoComplete="username"
              placeholder="Your unique handle"
              className={cn(errors.username && invalidClass)}
            />
          )}
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="register-name" label="Name" optional error={errors.name?.message}>
            {(control) => (
              <GlassInput
                {...control}
                {...register("name")}
                autoComplete="given-name"
                placeholder="How friends see you"
                className={cn(errors.name && invalidClass)}
              />
            )}
          </FormField>

          <FormField id="register-surname" label="Surname" optional error={errors.surname?.message}>
            {(control) => (
              <GlassInput
                {...control}
                {...register("surname")}
                autoComplete="family-name"
                placeholder="Your last name"
                className={cn(errors.surname && invalidClass)}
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
              className={cn(errors.password && invalidClass)}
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
              className={cn(errors.confirmPassword && invalidClass)}
            />
          )}
        </FormField>

        <GlassActionButton type="submit" variant="solid" size="lg" className="mt-2 w-full">
          Create account
        </GlassActionButton>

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
