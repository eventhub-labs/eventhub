import { useId, useRef, useState, type KeyboardEvent } from "react";

import {
  formatMarkdown,
  type MarkdownAction,
  type TextEdit,
} from "@/lib/markdown-format";

export type EditorTab = "write" | "preview";

export const editorTabs: EditorTab[] = ["write", "preview"];

const shortcuts: Partial<Record<string, MarkdownAction>> = { b: "bold", i: "italic" };

// Replaces part of the text the way typing would, so the browser keeps it in
// its undo history and Ctrl+Z works. execCommand is deprecated, but nothing
// replaces it for this yet; where it fails the text is set directly, which
// works but can't be undone.
function replaceText(textarea: HTMLTextAreaElement, edit: TextEdit) {
  if (edit.text === "" && edit.start === edit.end) return;
  textarea.focus();
  textarea.setSelectionRange(edit.start, edit.end);
  const replaced =
    edit.text === ""
      ? document.execCommand("delete")
      : document.execCommand("insertText", false, edit.text);
  if (!replaced) {
    textarea.setRangeText(edit.text, edit.start, edit.end);
    // setRangeText fires no input event, and React's onChange listens for one.
    textarea.dispatchEvent(new Event("input", { bubbles: true }));
  }
  textarea.setSelectionRange(edit.selection.start, edit.selection.end);
}

/** Tab state, ids and keyboard handling for MarkdownEditor. */
export function useMarkdownEditor(maxLength: number) {
  const [tab, setTab] = useState<EditorTab>("write");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const baseId = useId();
  const tabId = (mode: EditorTab) => `${baseId}-${mode}-tab`;
  const panelId = (mode: EditorTab) => `${baseId}-${mode}-panel`;

  const applyAction = (action: MarkdownAction) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const edit = formatMarkdown(
      textarea.value,
      { start: textarea.selectionStart, end: textarea.selectionEnd },
      action,
    );
    // maxLength only limits typing; a toolbar edit past the limit is skipped.
    const nextLength = textarea.value.length - (edit.end - edit.start) + edit.text.length;
    if (nextLength > maxLength) return;
    replaceText(textarea, edit);
  };

  const handleShortcut = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
    const action = shortcuts[event.key.toLowerCase()];
    if (!action) return;
    event.preventDefault();
    applyAction(action);
  };

  // glass-tabs has no keyboard support: arrow keys switch tabs here, and only
  // the selected tab is a Tab stop (the ARIA tabs pattern).
  const handleTabsKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const index = editorTabs.indexOf(tab);
    const keys: Record<string, number> = {
      ArrowRight: (index + 1) % editorTabs.length,
      ArrowLeft: (index - 1 + editorTabs.length) % editorTabs.length,
      Home: 0,
      End: editorTabs.length - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setTab(editorTabs[next]);
    document.getElementById(tabId(editorTabs[next]))?.focus();
  };

  return {
    tab,
    setTab,
    textareaRef,
    tabId,
    panelId,
    applyAction,
    handleShortcut,
    handleTabsKeyDown,
  };
}
