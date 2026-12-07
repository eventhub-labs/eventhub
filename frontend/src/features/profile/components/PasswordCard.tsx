import { FormField } from "@/components/FormField";
import { PasswordInput } from "@/components/PasswordInput";
import { GlassSurface } from "@/components/ui/glass";
import { GlassButton } from "@/components/ui/glass-button";
import { PASSWORD_MIN_LENGTH } from "@/features/register/register-schema";

// UI only until the form is wired to PATCH /users/me/password.
export function PasswordCard() {
  return (
    <GlassSurface tint={0.45} radius={28} contentClassName="p-6">
      <form
        noValidate
        aria-labelledby="password-heading"
        // Nothing to send yet; stops Enter or "Update password" from reloading the page.
        onSubmit={(event) => event.preventDefault()}
        className="flex flex-col gap-5"
      >
        <h2 id="password-heading" className="text-lg font-semibold">
          Password
        </h2>

        <div className="flex flex-col gap-4">
          <FormField id="password-current" label="Current password">
            {(control) => (
              <PasswordInput
                {...control}
                name="currentPassword"
                autoComplete="current-password"
                placeholder="Your current password"
              />
            )}
          </FormField>

          <FormField id="password-new" label="New password">
            {(control) => (
              <PasswordInput
                {...control}
                name="newPassword"
                autoComplete="new-password"
                placeholder={`At least ${PASSWORD_MIN_LENGTH} characters`}
              />
            )}
          </FormField>
        </div>

        <GlassButton
          type="submit"
          variant="capsule"
          size="sm"
          className="self-start focus-visible:ring-2 focus-visible:ring-white/70"
        >
          Update password
        </GlassButton>
      </form>
    </GlassSurface>
  );
}
