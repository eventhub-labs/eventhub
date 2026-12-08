import {
  Heading02Icon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  Link01Icon,
  QuoteDownIcon,
  SourceCodeIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { useState, type KeyboardEvent } from "react";

import { GlassSurface } from "@/components/ui/glass";
import type { MarkdownAction } from "@/lib/markdown-format";

interface Tool {
  action: MarkdownAction;
  label: string;
  icon: IconSvgElement;
  /** Shown in the tooltip; the editor handles the keys. */
  shortcut?: { label: string; aria: string };
}

const tools: Tool[] = [
  {
    action: "bold",
    label: "Bold",
    icon: TextBoldIcon,
    shortcut: { label: "Ctrl+B", aria: "Control+B" },
  },
  {
    action: "italic",
    label: "Italic",
    icon: TextItalicIcon,
    shortcut: { label: "Ctrl+I", aria: "Control+I" },
  },
  { action: "strikethrough", label: "Strikethrough", icon: TextStrikethroughIcon },
  { action: "heading", label: "Heading", icon: Heading02Icon },
  { action: "link", label: "Link", icon: Link01Icon },
  { action: "bulletList", label: "Bulleted list", icon: LeftToRightListBulletIcon },
  { action: "numberedList", label: "Numbered list", icon: LeftToRightListNumberIcon },
  { action: "quote", label: "Quote", icon: QuoteDownIcon },
  { action: "code", label: "Code", icon: SourceCodeIcon },
];

interface MarkdownToolbarProps {
  /** Id of the textarea the buttons format. */
  controls: string;
  onAction: (action: MarkdownAction) => void;
}

// One Tab stop for the whole row, arrow keys move between buttons (the ARIA
// toolbar pattern), so the form's fields stay a few Tab presses apart.
export function MarkdownToolbar({ controls, onAction }: MarkdownToolbarProps) {
  const [activeIndex, setActiveIndex] = useState(0);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: (activeIndex + 1) % tools.length,
      ArrowLeft: (activeIndex - 1 + tools.length) % tools.length,
      Home: 0,
      End: tools.length - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setActiveIndex(next);
    event.currentTarget.querySelectorAll("button")[next]?.focus();
  };

  return (
    <GlassSurface
      role="toolbar"
      aria-label="Formatting"
      aria-controls={controls}
      onKeyDown={handleKeyDown}
      tint={0.35}
      // Half the row height: a pill on one row, a rounded box if it wraps on phones.
      radius={22}
      contentClassName="flex flex-wrap items-center gap-0.5 p-1"
    >
      {tools.map((tool, index) => (
        <button
          key={tool.action}
          type="button"
          tabIndex={index === activeIndex ? 0 : -1}
          aria-label={tool.label}
          aria-keyshortcuts={tool.shortcut?.aria}
          title={tool.shortcut ? `${tool.label} (${tool.shortcut.label})` : tool.label}
          onFocus={() => setActiveIndex(index)}
          // Keeps focus (and the selection) in the textarea on click.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => onAction(tool.action)}
          className="flex size-9 items-center justify-center rounded-full text-white/70 outline-none transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70"
        >
          <HugeiconsIcon icon={tool.icon} size={18} aria-hidden />
        </button>
      ))}
    </GlassSurface>
  );
}
