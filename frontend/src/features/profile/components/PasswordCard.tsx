import { FormError } from "@/components/FormError";
import { FormField } from "@/components/FormField";
import { PasswordInput } from "@/components/PasswordInput";
import { GlassSurface } from "@/components/ui/glass";
import { GlassButton } from "@/components/ui/glass-button";
import { usePasswordForm } from "@/features/profile/hooks/usePasswordForm";
import { PASSWORD_MIN_LENGTH } from "@/features/register/register-schema";

interface PasswordCardProps {
  /** Tells password managers whose saved password to update. */
  username: string;
}

// Changes the password (PATCH /users/me/password); the user stays signed in.
export function PasswordCard({ username }: PasswordCardProps) {
  const { form, onSubmit, statusMessage } = usePasswordForm();
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <GlassSurface tint={0.45} radius={28} contentClassName="p-6">
      <form
        noValidate
        aria-labelledby="password-heading"
        onSubmit={onSubmit}
        className="flex flex-col gap-5"
      >
        <h2 id="password-heading" className="text-lg font-semibold">
          Password
        </h2>

        {/* Password managers look for a username next to a new password.
            `hidden` rather than type="hidden", which they ignore. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={username}
          readOnly
          hidden
        />

        <div className="flex flex-col gap-4">
          <FormField
            id="password-current"
            label="Current password"
            error={errors.currentPassword?.message}
          >
            {(control) => (
              <PasswordInput
                {...control}
                {...register("currentPassword")}
                autoComplete="current-password"
                placeholder="Your current password"
              />
            )}
          </FormField>

          <FormField
            id="password-new"
            label="New password"
            error={errors.newPassword?.message}
          >
            {(control) => (
              <PasswordInput
                {...control}
                {...register("newPassword")}
                autoComplete="new-password"
                placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
              />
            )}
          </FormField>
        </div>

        <FormError message={errors.root?.server?.message} />

        <div className="flex flex-wrap items-center gap-3">
          <GlassButton
            type="submit"
            variant="capsule"
            size="sm"
            disabled={isSubmitting}
            className="focus-visible:ring-2 focus-visible:ring-white/70"
          >
            {isSubmitting ? "Updating…" : "Update password"}
          </GlassButton>
          {/* Always rendered, so screen readers announce the text when it appears. */}
          <p role="status" className="text-sm text-white/70">
            {statusMessage}
          </p>
        </div>
      </form>
    </GlassSurface>
  );
}
