import { describe, expect, it } from "vitest";

import {
  applyTextEdit,
  formatMarkdown,
  type MarkdownAction,
} from "@/lib/markdown-format";

// « and » mark the selection (together: the cursor), before and after the
// edit, so each case reads like the textarea looks.
function format(input: string, action: MarkdownAction): string {
  const start = input.indexOf("«");
  const end = input.indexOf("»") - 1;
  const value = input.replace("«", "").replace("»", "");
  const edit = formatMarkdown(value, { start, end }, action);
  const next = applyTextEdit(value, edit);
  const { start: from, end: to } = edit.selection;
  return `${next.slice(0, from)}«${next.slice(from, to)}»${next.slice(to)}`;
}

describe("formatMarkdown: bold, italic, strikethrough, inline code", () => {
  it("wraps the selection and keeps it selected", () => {
    expect(format("say «hi» now", "bold")).toBe("say **«hi»** now");
  });

  it("inserts a selected placeholder when nothing is selected", () => {
    expect(format("say «» now", "bold")).toBe("say **«bold text»** now");
  });

  it("unwraps when the markers are just outside the selection", () => {
    expect(format("say **«hi»** now", "bold")).toBe("say «hi» now");
  });

  it("unwraps when the markers are selected too", () => {
    expect(format("say «**hi**» now", "bold")).toBe("say «hi» now");
  });

  it("removes an empty pair around the cursor", () => {
    expect(format("say **«»** now", "bold")).toBe("say «» now");
  });

  it("leaves spaces at the edges of the selection outside the markers", () => {
    expect(format("say« hi »now", "bold")).toBe("say **«hi»** now");
  });

  it("wraps text at the very start", () => {
    expect(format("«hi» there", "bold")).toBe("**«hi»** there");
  });

  it("uses _ for italic, ~~ for strikethrough and ` for code", () => {
    expect(format("«hi»", "italic")).toBe("_«hi»_");
    expect(format("«hi»", "strikethrough")).toBe("~~«hi»~~");
    expect(format("run «npm i»", "code")).toBe("run `«npm i»`");
  });
});

describe("formatMarkdown: code block", () => {
  it("fences a selection spanning lines, whole lines included", () => {
    expect(format("x«a\nb»y", "code")).toBe("```\n«xa\nby»\n```");
  });

  it("removes the fences when the block is selected", () => {
    expect(format("«```\na\nb\n```»", "code")).toBe("«a\nb»");
  });
});

describe("formatMarkdown: link", () => {
  it("links the selected text and selects the address placeholder", () => {
    expect(format("see «docs»", "link")).toBe("see [docs](«url»)");
  });

  it("inserts a selected label placeholder when nothing is selected", () => {
    expect(format("see «»", "link")).toBe("see [«link text»](url)");
  });

  it("uses a selected address as the target", () => {
    expect(format("see «https://x.dev»", "link")).toBe(
      "see [«link text»](https://x.dev)",
    );
  });
});

describe("formatMarkdown: line markers", () => {
  it("prefixes every selected line and selects the result", () => {
    expect(format("«a\nb»", "bulletList")).toBe("«- a\n- b»");
  });

  it("covers whole lines when the selection starts or ends mid-line", () => {
    expect(format("a«b\nc»d\ne", "bulletList")).toBe("«- ab\n- cd»\ne");
  });

  it("doesn't reach into the next line when the selection ends after a line break", () => {
    expect(format("«a\n»b", "bulletList")).toBe("«- a»\nb");
  });

  it("keeps blank lines between items blank", () => {
    expect(format("«a\n\nb»", "bulletList")).toBe("«- a\n\n- b»");
  });

  it("starts an item on the empty line under the cursor", () => {
    expect(format("x\n«»", "bulletList")).toBe("x\n- «»");
  });

  it("keeps the cursor's place in the line", () => {
    expect(format("he«»llo", "bulletList")).toBe("- he«»llo");
  });

  it("puts the marker after the indentation", () => {
    expect(format("  «a»", "bulletList")).toBe("«  - a»");
  });

  it("removes the marker when every line has it", () => {
    expect(format("«- a\n- b»", "bulletList")).toBe("«a\nb»");
    expect(format("- he«»llo", "bulletList")).toBe("he«»llo");
  });

  it("keeps the cursor on the line when it sat inside the removed marker", () => {
    expect(format("-«» hello", "bulletList")).toBe("«»hello");
  });

  it("numbers lines in order", () => {
    expect(format("«a\nb\nc»", "numberedList")).toBe("«1. a\n2. b\n3. c»");
  });

  it("turns a bulleted list into a numbered one and back", () => {
    expect(format("«- a\n- b»", "numberedList")).toBe("«1. a\n2. b»");
    expect(format("«1. a\n2. b»", "bulletList")).toBe("«- a\n- b»");
  });

  it("removes numbers when every line has one", () => {
    expect(format("«1. a\n2. b»", "numberedList")).toBe("«a\nb»");
  });

  it("adds a heading, and removes any heading level", () => {
    expect(format("«»Title", "heading")).toBe("## «»Title");
    expect(format("«### Title»", "heading")).toBe("«Title»");
  });

  it("quotes lines and unquotes them", () => {
    expect(format("«a\nb»", "quote")).toBe("«> a\n> b»");
    expect(format("«> a\n>b»", "quote")).toBe("«a\nb»");
  });
});
