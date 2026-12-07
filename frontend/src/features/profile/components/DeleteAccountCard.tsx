import { GlassSurface } from "@/components/ui/glass";
import { GlassButton } from "@/components/ui/glass-button";

// The button does nothing yet; the flow it needs (password confirmation, owned
// events transferred or deleted first) is in project.md "Later".
export function DeleteAccountCard() {
  return (
    <GlassSurface
      tint={0.3}
      tintColor="244,63,94"
      radius={28}
      contentClassName="p-6"
    >
      <section
        aria-labelledby="delete-account-heading"
        className="flex flex-col items-start gap-5"
      >
        <h2 id="delete-account-heading" className="text-lg font-semibold">
          Delete account
        </h2>
        <GlassButton
          variant="capsule"
          size="sm"
          className="ring-1 ring-rose-300/60 focus-visible:ring-2 focus-visible:ring-rose-200"
        >
          {/* The capsule sets white text on its inner surface, so the colour goes on the label. */}
          <span className="text-rose-200">Delete account</span>
        </GlassButton>
      </section>
    </GlassSurface>
  );
}
