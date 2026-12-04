import { Extension, InputRule, type AnyExtension, type Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import Mention, { type MentionOptions } from "@tiptap/extension-mention";
import { HardBreak } from "@tiptap/extension-hard-break";
import { Markdown } from "@tiptap/markdown";
import { Placeholder } from "@tiptap/extensions";
import { stringifyMention } from "@/components/mention/mentionUtils";

/**
 * A mention keeps the app's `@[type:id:label]` token in the Markdown, so search,
 * the mention index and the chronicle read notes exactly as before.
 */
const MentionToken = Mention.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      kind: {
        default: "",
        parseHTML: (el) => el.getAttribute("data-kind") ?? "",
        renderHTML: (attrs) => ({ "data-kind": attrs.kind }),
      },
    };
  },
  markdownTokenizer: {
    name: "mention",
    level: "inline",
    start: (src: string) => src.indexOf("@["),
    tokenize(src: string) {
      const match = /^@\[([^:\]]+):([^:\]]+):([^\]]+)\]/.exec(src);
      if (!match) return undefined;
      return { type: "mention", raw: match[0], attributes: { kind: match[1], id: match[2], label: match[3] } };
    },
  },
  parseMarkdown: (token, h) => h.createNode("mention", token.attributes),
  renderMarkdown: (node) => stringifyMention(node.attrs?.kind ?? "", node.attrs?.id ?? "", node.attrs?.label ?? ""),
});

/** A line break is saved as a bare newline: with `breaks` on it reads back as one, as in the old plain notes. */
const NewlineBreak = HardBreak.extend({
  renderMarkdown: () => "\n",
});

/**
 * Enter in a plain paragraph starts a new line, as it did in the old text field.
 * Enter on an empty line starts a new paragraph (a blank line in Markdown), where
 * "- " or "1. " start a list. Lists, quotes and the mention picker keep their own Enter.
 */
const EnterIsNewLine = Extension.create({
  name: "enterIsNewLine",
  // Before the core Enter (100), after the mention picker (101), which takes Enter while open.
  priority: 100.5,
  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        const { $from, empty } = editor.state.selection;
        if (!empty || $from.parent.type.name !== "paragraph" || $from.depth !== 1) return false;
        if ($from.nodeBefore?.type.name === "hardBreak") {
          return editor.chain().deleteRange({ from: $from.pos - 1, to: $from.pos }).splitBlock().run();
        }
        return editor.commands.setHardBreak();
      },
    };
  },
  // Input rules read the text before the cursor; a line break reads as "\n" (one character, like the node).
  extendNodeSchema(extension) {
    return extension.name === "hardBreak" ? { toText: () => "\n", leafText: () => "\n" } : {};
  },
  // A list or quote marker typed at the start of a line (after a line break) starts that
  // block right away, as Markdown reads it when the note is opened again.
  addInputRules() {
    return [
      new InputRule({
        find: /\n(-|\*|\+|\d+\.|>|\[[ xX]?\])\s$/,
        handler: ({ range, match, chain }) => {
          const marker = match[1];
          const c = chain().deleteRange(range).splitBlock();
          if (marker === ">") c.toggleBlockquote();
          else if (marker.startsWith("[")) c.toggleTaskList();
          else if (/\d/.test(marker)) c.toggleOrderedList();
          else c.toggleBulletList();
          c.run();
        },
      }),
    ];
  },
});

export function richTextExtensions({ suggestion, placeholder }: { suggestion?: MentionOptions["suggestion"]; placeholder?: string } = {}): AnyExtension[] {
  return [
    StarterKit.configure({
      hardBreak: false,
      code: false,
      codeBlock: false,
      horizontalRule: false,
      underline: false,
      heading: { levels: [2, 3] },
      link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
    }),
    NewlineBreak,
    EnterIsNewLine,
    TaskList,
    TaskItem.configure({ nested: true }),
    MentionToken.configure({
      HTMLAttributes: { class: "rich-text-mention" },
      renderText: ({ node }) => `@${node.attrs.label}`,
      ...(suggestion ? { suggestion } : {}),
    }),
    Markdown.configure({ markedOptions: { gfm: true, breaks: true } }),
    ...(placeholder ? [Placeholder.configure({ placeholder })] : []),
  ];
}

/** The note's Markdown, without the empty lines the editor keeps after a final list or quote. */
export function toMarkdown(editor: Editor): string {
  return editor.getMarkdown().replace(/\s+$/, "");
}
