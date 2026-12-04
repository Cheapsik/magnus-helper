import { afterEach, describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import { richTextExtensions, toMarkdown } from "./richTextExtensions";

let editor: Editor | null = null;
afterEach(() => editor?.destroy());

function open(markdown: string) {
  editor = new Editor({ element: document.createElement("div"), extensions: richTextExtensions(), content: markdown, contentType: "markdown" });
  return editor;
}

/** Types like a keyboard does, so input rules run. */
function type(e: Editor, text: string) {
  for (const ch of text) {
    const { from, to } = e.state.selection;
    const handled = e.view.someProp("handleTextInput", (f) => f(e.view, from, to, ch, () => e.state.tr.insertText(ch, from, to)));
    if (!handled) e.view.dispatch(e.state.tr.insertText(ch, from, to));
  }
}

/** Opening a note in the editor and saving it again must not change what was stored. */
function roundTrip(markdown: string) {
  return toMarkdown(open(markdown));
}

describe("rich text Markdown", () => {
  it.each([
    ["one line", "Spotkali karczmarza."],
    ["single line breaks", "Spotkali karczmarza.\nZapłacili 3 srebrniki."],
    ["paragraphs", "Pierwszy akapit.\n\nDrugi akapit."],
    ["formatting", "**Ważne**: *cicho* i ~~głośno~~"],
    ["heading", "## Plan\n\nWejść od tyłu."],
    ["bullet list", "- jeden\n- dwa"],
    ["checklist", "- [ ] zadanie\n- [x] zrobione"],
    ["quote", "> Cisza przed burzą."],
    ["link", "[mapa](https://example.com)"],
    ["mention", "Uwaga na @[NPC:n1:Jan Kowalski] przy bramie."],
    ["mention at line start", "@[Potwór:m-2:Wilk] wyje."],
  ])("keeps %s unchanged", (_, markdown) => {
    expect(roundTrip(markdown)).toBe(markdown);
  });

  it("reads a mention token as a mention node", () => {
    const json = open("Do @[NPC:n1:Jan Kowalski]!").getJSON();
    const mention = json.content?.[0].content?.find((n) => n.type === "mention");
    expect(mention).toMatchObject({ attrs: { kind: "NPC", id: "n1", label: "Jan Kowalski" } });
  });

  it("reads a single newline as a line break, not a joined line", () => {
    const json = open("a\nb").getJSON();
    expect(json.content?.[0].content?.map((n) => n.type)).toEqual(["text", "hardBreak", "text"]);
  });

  it("Enter starts a new line, Enter on an empty line a new paragraph", () => {
    const e = open("a");
    e.commands.focus("end");
    e.commands.keyboardShortcut("Enter");
    e.commands.insertContent("b");
    expect(toMarkdown(e)).toBe("a\nb");
    e.commands.keyboardShortcut("Enter");
    e.commands.keyboardShortcut("Enter");
    e.commands.insertContent("c");
    expect(toMarkdown(e)).toBe("a\nb\n\nc");
  });

  it("Enter inside a list adds an item", () => {
    const e = open("- jeden");
    e.commands.focus("end");
    e.commands.keyboardShortcut("Enter");
    e.commands.insertContent("dwa");
    expect(toMarkdown(e)).toBe("- jeden\n- dwa");
  });

  it.each([
    ["- ", "a\n\n- b"],
    ["1. ", "a\n\n1. b"],
    ["[ ] ", "a\n\n- [ ] b"],
    ["> ", "a\n\n> b"],
  ])("a %j typed at a new line starts that block, as reopening would", (marker, expected) => {
    const e = open("a");
    e.commands.focus("end");
    e.commands.keyboardShortcut("Enter");
    type(e, `${marker}b`);
    expect(toMarkdown(e)).toBe(expected);
  });
});
