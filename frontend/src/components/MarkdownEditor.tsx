import type { FieldControlProps } from "@/components/FormField";
import { GlassTextarea } from "@/components/GlassTextarea";
import { MarkdownContent } from "@/components/MarkdownContent";
import { MarkdownToolbar } from "@/components/MarkdownToolbar";
import { GlassSurface } from "@/components/ui/glass";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/glass-tabs";
import {
  editorTabs,
  useMarkdownEditor,
  type EditorTab,
} from "@/hooks/useMarkdownEditor";
import { cn } from "@/lib/utils";

const tabLabels: Record<EditorTab, string> = { write: "Write", preview: "Preview" };

interface MarkdownEditorProps extends FieldControlProps {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  name?: string;
  placeholder?: string;
}

// Markdown textarea with a formatting toolbar, a preview tab and a character
// counter. Receives FormField's wiring like any other input.
export function MarkdownEditor({
  id,
  value,
  onChange,
  maxLength,
  name,
  placeholder,
  className,
  "aria-invalid": ariaInvalid,
  "aria-describedby": describedBy,
}: MarkdownEditorProps) {
  const {
    tab,
    setTab,
    textareaRef,
    tabId,
    panelId,
    applyAction,
    handleShortcut,
    handleTabsKeyDown,
  } = useMarkdownEditor(maxLength);
  const counterId = `${id}-count`;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs
          value={tab}
          onValueChange={(next) => setTab(next === "preview" ? "preview" : "write")}
        >
          <TabsList role="tablist" aria-label="Editor mode" onKeyDown={handleTabsKeyDown}>
            {editorTabs.map((mode) => (
              <TabsTrigger
                key={mode}
                value={mode}
                id={tabId(mode)}
                aria-controls={panelId(mode)}
                tabIndex={mode === tab ? 0 : -1}
                className="focus-visible:ring-2 focus-visible:ring-white/70"
              >
                {tabLabels[mode]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        {tab === "write" && <MarkdownToolbar controls={id} onAction={applyAction} />}
      </div>

      {/* Our own panels instead of glass-tabs' TabsContent, which unmounts the
          hidden one: the textarea would lose its undo history on every preview. */}
      <div
        role="tabpanel"
        id={panelId("write")}
        aria-labelledby={tabId("write")}
        hidden={tab !== "write"}
      >
        <GlassTextarea
          ref={textareaRef}
          id={id}
          name={name}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleShortcut}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={ariaInvalid}
          aria-describedby={[describedBy, counterId].filter(Boolean).join(" ")}
          className={className}
        />
      </div>

      <div
        role="tabpanel"
        id={panelId("preview")}
        aria-labelledby={tabId("preview")}
        hidden={tab !== "preview"}
        // Focusable so keyboard users can reach and scroll the preview.
        tabIndex={0}
        className="rounded-[20px] outline-none focus-visible:ring-2 focus-visible:ring-white/70"
      >
        {/* Rendered only while shown, so typing doesn't parse markdown on every key. */}
        {tab === "preview" && (
          <GlassSurface tint={0.4} radius={20} contentClassName="min-h-28 px-4 py-3">
            {value.trim() ? (
              <MarkdownContent>{value}</MarkdownContent>
            ) : (
              <p className="text-sm text-white/40">Nothing to preview yet.</p>
            )}
          </GlassSurface>
        )}
      </div>

      <p
        id={counterId}
        className={cn(
          "self-end text-xs tabular-nums",
          value.length >= maxLength ? "text-rose-300" : "text-white/50",
        )}
      >
        {value.length} / {maxLength}
        <span className="sr-only"> characters</span>
      </p>
    </div>
  );
}
