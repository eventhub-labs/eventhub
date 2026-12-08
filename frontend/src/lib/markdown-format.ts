// Text edits behind the markdown toolbar. Pure functions over the text and the
// selection, so the editor can apply them in a way that keeps the browser's
// undo history, and tests don't need a DOM.

export type MarkdownAction =
  | "bold"
  | "italic"
  | "strikethrough"
  | "code"
  | "link"
  | "heading"
  | "bulletList"
  | "numberedList"
  | "quote";

export interface TextSelection {
  start: number;
  end: number;
}

/** Replace `start`–`end` of the old text with `text`, then select `selection` in the new text. */
export interface TextEdit {
  start: number;
  end: number;
  text: string;
  selection: TextSelection;
}

export function applyTextEdit(value: string, edit: TextEdit): string {
  return value.slice(0, edit.start) + edit.text + value.slice(edit.end);
}

export function formatMarkdown(
  value: string,
  selection: TextSelection,
  action: MarkdownAction,
): TextEdit {
  switch (action) {
    case "bold":
      return toggleWrap(value, selection, "**", "bold text");
    case "italic":
      // "_" rather than "*", so italic can't be mistaken for half of a bold "**".
      return toggleWrap(value, selection, "_", "italic text");
    case "strikethrough":
      return toggleWrap(value, selection, "~~", "strikethrough text");
    case "code":
      return value.slice(selection.start, selection.end).includes("\n")
        ? toggleCodeBlock(value, selection)
        : toggleWrap(value, selection, "`", "code");
    case "link":
      return insertLink(value, selection);
    default:
      return toggleLinePrefix(value, selection, action);
  }
}

// Markers around spaces don't format: "**word **" isn't bold. So spaces at the
// edges of the selection stay outside.
function trimSelection(value: string, { start, end }: TextSelection): TextSelection {
  while (start < end && /\s/.test(value[start])) start++;
  while (end > start && /\s/.test(value[end - 1])) end--;
  return { start, end };
}

function toggleWrap(
  value: string,
  selection: TextSelection,
  marker: string,
  placeholder: string,
): TextEdit {
  const { start, end } = trimSelection(value, selection);
  const selected = value.slice(start, end);
  const size = marker.length;

  // Markers just outside the selection, as left by the last click: **|text|**
  if (
    start >= size &&
    value.slice(start - size, start) === marker &&
    value.slice(end, end + size) === marker
  ) {
    return {
      start: start - size,
      end: end + size,
      text: selected,
      selection: { start: start - size, end: end - size },
    };
  }

  // Markers selected together with the text: |**text**|
  if (
    selected.length >= size * 2 &&
    selected.startsWith(marker) &&
    selected.endsWith(marker)
  ) {
    const inner = selected.slice(size, -size);
    return { start, end, text: inner, selection: { start, end: start + inner.length } };
  }

  // Nothing selected: a selected placeholder, so typing replaces it.
  const inner = selected || placeholder;
  return {
    start,
    end,
    text: marker + inner + marker,
    selection: { start: start + size, end: start + size + inner.length },
  };
}

/** Whole lines covered by the selection. */
function expandToLines(value: string, { start, end }: TextSelection): TextSelection {
  // A selection ending right after a line break (e.g. a triple-clicked line)
  // doesn't reach into the next line.
  if (end > start && value[end - 1] === "\n") end--;
  const lineStart = start === 0 ? 0 : value.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = value.indexOf("\n", end);
  return { start: lineStart, end: lineEnd === -1 ? value.length : lineEnd };
}

const FENCE = "```";

function toggleCodeBlock(value: string, selection: TextSelection): TextEdit {
  const range = expandToLines(value, selection);
  const lines = value.slice(range.start, range.end).split("\n");

  if (lines.length >= 2 && lines[0].startsWith(FENCE) && lines.at(-1) === FENCE) {
    const text = lines.slice(1, -1).join("\n");
    return { ...range, text, selection: { start: range.start, end: range.start + text.length } };
  }

  const code = lines.join("\n");
  const opening = `${FENCE}\n`;
  return {
    ...range,
    text: `${opening}${code}\n${FENCE}`,
    selection: {
      start: range.start + opening.length,
      end: range.start + opening.length + code.length,
    },
  };
}

const LINK_TEXT = "link text";
const LINK_URL = "url";

function insertLink(value: string, selection: TextSelection): TextEdit {
  const { start, end } = trimSelection(value, selection);
  const selected = value.slice(start, end);

  // A selected address becomes the target; the user still needs to name it.
  if (/^(https?:\/\/|mailto:)\S+$/.test(selected)) {
    return {
      start,
      end,
      text: `[${LINK_TEXT}](${selected})`,
      selection: { start: start + 1, end: start + 1 + LINK_TEXT.length },
    };
  }

  const label = selected || LINK_TEXT;
  const text = `[${label}](${LINK_URL})`;
  // With text selected, the address is what's missing; otherwise the label.
  const urlStart = start + label.length + 3;
  return {
    start,
    end,
    text,
    selection: selected
      ? { start: urlStart, end: urlStart + LINK_URL.length }
      : { start: start + 1, end: start + 1 + label.length },
  };
}

type LineAction = "heading" | "bulletList" | "numberedList" | "quote";

const HEADING = /^#{1,6}\s+/;
const BULLET = /^[-*+]\s+/;
const NUMBER = /^\d+[.)]\s+/;
const ANY_LIST = /^([-*+]|\d+[.)])\s+/;
const QUOTE = /^>\s?/;

/** Marker that toggles a line off when every line has it. */
const ownMarker: Record<LineAction, RegExp> = {
  heading: HEADING,
  bulletList: BULLET,
  numberedList: NUMBER,
  quote: QUOTE,
};

/** Marker replaced when adding, so a bullet list turns into a numbered one and back. */
const replacedMarker: Record<LineAction, RegExp> = {
  heading: HEADING,
  bulletList: ANY_LIST,
  numberedList: ANY_LIST,
  quote: QUOTE,
};

function prefixFor(action: LineAction, number: number): string {
  switch (action) {
    case "heading":
      return "## ";
    case "bulletList":
      return "- ";
    case "numberedList":
      return `${number}. `;
    case "quote":
      return "> ";
  }
}

function toggleLinePrefix(
  value: string,
  selection: TextSelection,
  action: LineAction,
): TextEdit {
  const range = expandToLines(value, selection);
  const original = value.slice(range.start, range.end);
  const lines = original.split("\n").map((line) => {
    const indent = /^\s*/.exec(line)?.[0] ?? "";
    return { indent, content: line.slice(indent.length) };
  });
  const filled = lines.filter((line) => line.content !== "");
  const remove =
    filled.length > 0 && filled.every((line) => ownMarker[action].test(line.content));

  let number = 0;
  const text = lines
    .map(({ indent, content }) => {
      if (remove) return indent + content.replace(ownMarker[action], "");
      // Blank lines between items stay blank, unless the cursor is on one:
      // then that's where the new item starts.
      if (content === "" && filled.length > 0) return indent;
      number += 1;
      return indent + prefixFor(action, number) + content.replace(replacedMarker[action], "");
    })
    .join("\n");

  if (selection.start !== selection.end) {
    return { ...range, text, selection: { start: range.start, end: range.start + text.length } };
  }
  // A cursor covers one line: it keeps its place in the text, shifted by the
  // marker added or removed in front of it.
  const cursor = Math.max(range.start, selection.start + text.length - original.length);
  return { ...range, text, selection: { start: cursor, end: cursor } };
}
