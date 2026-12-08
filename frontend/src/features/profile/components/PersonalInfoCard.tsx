import { type ReactNode, useState } from "react";

import { FormField } from "@/components/FormField";
import { MarkdownEditor } from "@/components/MarkdownEditor";
import { GlassSurface } from "@/components/ui/glass";
import { GlassButton } from "@/components/ui/glass-button";
import { GlassInput } from "@/components/ui/glass-input";
import type { SessionUser } from "@/types/auth";
import type { CurrentUserProfile } from "@/types/user";

// Same limit as the backend (ModifyProfileRequestDTO.aboutMe).
const ABOUT_MAX_LENGTH = 1000;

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

// UI only until the form is wired to PATCH /users/me. The inputs are
// uncontrolled with the saved values as defaults, so the native reset of
// "Cancel" restores them without extra state.
export function PersonalInfoCard({ user, profile, status }: PersonalInfoCardProps) {
  // The session stands in while the form is disabled. It usually holds the
  // same values, so the fields don't flash empty before the server answers.
  const saved = profile ?? user;
  const savedAbout = profile?.aboutMe ?? "";
  // Controlled, unlike the inputs: the preview and the counter need the text.
  const [about, setAbout] = useState(savedAbout);

  return (
    <GlassSurface tint={0.45} radius={28} contentClassName="p-6">
      <form
        noValidate
        aria-labelledby="personal-info-heading"
        // Nothing to save yet; stops Enter or "Save changes" from reloading the page.
        onSubmit={(event) => event.preventDefault()}
        // A native reset doesn't reach React state.
        onReset={() => setAbout(savedAbout)}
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
            <FormField id="profile-name" label="First name">
              {(control) => (
                <GlassInput
                  {...control}
                  name="name"
                  defaultValue={saved.name ?? ""}
                  autoComplete="given-name"
                  placeholder="First name"
                />
              )}
            </FormField>

            <FormField id="profile-surname" label="Surname">
              {(control) => (
                <GlassInput
                  {...control}
                  name="surname"
                  defaultValue={saved.surname ?? ""}
                  autoComplete="family-name"
                  placeholder="Surname"
                />
              )}
            </FormField>

            <FormField
              id="profile-username"
              label="Username"
              hint="Others can find and invite you by this name."
            >
              {(control) => (
                <GlassInput
                  {...control}
                  name="username"
                  defaultValue={saved.username}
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

            <FormField id="profile-email" label="Email">
              {(control) => (
                <GlassInput
                  {...control}
                  name="email"
                  type="email"
                  defaultValue={saved.email}
                  autoComplete="email"
                  placeholder="you@example.com"
                />
              )}
            </FormField>

            <FormField id="profile-phone" label="Phone" optional>
              {(control) => (
                <GlassInput
                  {...control}
                  name="phone"
                  type="tel"
                  defaultValue={profile?.phone ?? ""}
                  autoComplete="tel"
                  // No spaces: the backend accepts only "+" and digits
                  // (ModifyProfileRequestDTO.phone).
                  placeholder="+48123456789"
                />
              )}
            </FormField>

            <div className="sm:col-span-2">
              <FormField id="profile-about" label="About you" optional>
                {(control) => (
                  <MarkdownEditor
                    {...control}
                    name="about"
                    value={about}
                    onChange={setAbout}
                    maxLength={ABOUT_MAX_LENGTH}
                    placeholder="A few words so friends recognise you"
                    className="font-normal"
                  />
                )}
              </FormField>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <GlassButton
              type="reset"
              variant="capsule"
              size="sm"
              className="focus-visible:ring-2 focus-visible:ring-white/70"
            >
              Cancel
            </GlassButton>
            <GlassButton type="submit" variant="solid" size="sm">
              Save changes
            </GlassButton>
          </div>
        </fieldset>
      </form>
    </GlassSurface>
  );
}
