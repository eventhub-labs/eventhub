import type { ReactNode } from "react";
import { Controller } from "react-hook-form";

import { FormError } from "@/components/FormError";
import { FormField } from "@/components/FormField";
import { MarkdownEditor } from "@/components/MarkdownEditor";
import { GlassSurface } from "@/components/ui/glass";
import { GlassButton } from "@/components/ui/glass-button";
import { GlassInput } from "@/components/ui/glass-input";
import { useProfileForm } from "@/features/profile/hooks/useProfileForm";
import { ABOUT_MAX_LENGTH } from "@/features/profile/profile-schema";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types/auth";
import type { CurrentUserProfile } from "@/types/user";

interface PersonalInfoCardProps {
  /** Fills the fields while `profile` is null. */
  user: SessionUser;
  /**
   * From GET /users/me; the form's values. Null while it loads or when it
   * failed: the form is disabled then.
   */
  profile: CurrentUserProfile | null;
  /** Shown next to the heading, e.g. why the form is disabled. */
  status?: ReactNode;
}

// Saves to PATCH /users/me. While the profile is missing, the session fills
// the fields: it usually holds the same values, so they don't flash empty
// before the server answers.
export function PersonalInfoCard({ user, profile, status }: PersonalInfoCardProps) {
  const { form, onSubmit, onCancel, saveMessage } = useProfileForm(profile, user);
  const {
    register,
    formState: { errors, isSubmitting },
  } = form;

  return (
    <GlassSurface tint={0.45} radius={28} contentClassName="p-6">
      <form
        noValidate
        aria-labelledby="personal-info-heading"
        onSubmit={onSubmit}
        className="flex flex-col gap-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 id="personal-info-heading" className="text-lg font-semibold">
            Personal information
          </h2>
          {status}
        </div>

        {/* Disables every control inside at once. No dimming: opacity on a
            parent would stop the glass inside it from blurring. min-w-0: a
            fieldset is otherwise as wide as its widest content. */}
        <fieldset disabled={!profile} className="flex min-w-0 flex-col gap-5">
          <div className="grid items-start gap-4 sm:grid-cols-2">
            <FormField id="profile-name" label="First name" error={errors.name?.message}>
              {(control) => (
                <GlassInput
                  {...control}
                  {...register("name")}
                  autoComplete="given-name"
                  placeholder="First name"
                />
              )}
            </FormField>

            <FormField id="profile-surname" label="Surname" error={errors.surname?.message}>
              {(control) => (
                <GlassInput
                  {...control}
                  {...register("surname")}
                  autoComplete="family-name"
                  placeholder="Surname"
                />
              )}
            </FormField>

            <FormField
              id="profile-username"
              label="Username"
              hint="Others can find and invite you by this name."
              error={errors.username?.message}
            >
              {(control) => (
                <GlassInput
                  {...control}
                  {...register("username")}
                  autoComplete="username"
                  placeholder="username"
                  // Block + text-sm: GlassInput's icon wrapper inherits the
                  // page's 24 px line height, which made this field 4 px taller
                  // than the others. As a block child the wrapper has no line
                  // box of its own, so the row is 20 px like the input. Raised
                  // 2 px: Figtree draws "@" low, below the typed text's centre.
                  icon={
                    <span aria-hidden className="block -translate-y-0.5 text-sm">
                      @
                    </span>
                  }
                />
              )}
            </FormField>

            <FormField
              id="profile-email"
              label="Email"
              hint="You sign in with this email."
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
              id="profile-phone"
              label="Phone"
              optional
              error={errors.phone?.message}
            >
              {(control) => (
                <GlassInput
                  {...control}
                  {...register("phone")}
                  type="tel"
                  autoComplete="tel"
                  // No spaces: the backend accepts only "+" and digits
                  // (ModifyProfileRequestDTO.phone).
                  placeholder="+48123456789"
                />
              )}
            </FormField>

            <div className="sm:col-span-2">
              <FormField
                id="profile-about"
                label="About you"
                optional
                error={errors.aboutMe?.message}
              >
                {(control) => (
                  // Controlled, unlike the inputs: the preview and the counter need the text.
                  <Controller
                    name="aboutMe"
                    control={form.control}
                    render={({ field }) => (
                      <MarkdownEditor
                        {...control}
                        name={field.name}
                        value={field.value}
                        onChange={field.onChange}
                        maxLength={ABOUT_MAX_LENGTH}
                        placeholder="A few words so friends recognise you"
                        // Merged: FormField's className carries the error ring.
                        className={cn(control.className, "font-normal")}
                      />
                    )}
                  />
                )}
              </FormField>
            </div>
          </div>

          <FormError message={errors.root?.server?.message} />

          <div className="flex flex-wrap items-center justify-end gap-3">
            {/* Always rendered, so screen readers announce the text when it appears. */}
            <p role="status" className="mr-auto text-sm text-white/70">
              {saveMessage}
            </p>
            <GlassButton
              variant="capsule"
              size="sm"
              onClick={onCancel}
              className="focus-visible:ring-2 focus-visible:ring-white/70"
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="solid" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : "Save changes"}
            </GlassButton>
          </div>
        </fieldset>
      </form>
    </GlassSurface>
  );
}
