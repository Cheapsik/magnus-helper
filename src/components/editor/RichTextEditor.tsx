import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  EditorContent,
  NodeViewContent,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  useEditorState,
  type Editor,
  type ReactNodeViewProps,
} from "@tiptap/react";
import { TaskItem } from "@tiptap/extension-list";
import type { MentionNodeAttrs, MentionOptions } from "@tiptap/extension-mention";
import { PluginKey } from "@tiptap/pm/state";
import { exitSuggestion } from "@tiptap/suggestion";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListChecks, ListOrdered, Quote, Redo2, Strikethrough, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { buildSearchIndex, type SearchResultItem } from "@/components/command-palette/searchUtils";
import { MentionDropdown } from "@/components/mention/MentionDropdown";
import { mapTypeToDrawerType } from "@/components/mention/mentionUtils";
import { useDrawer } from "@/context/DrawerContext";
import { cn } from "@/lib/utils";
import { richTextExtensions, toMarkdown } from "./richTextExtensions";

export interface RichTextEditorProps {
  /** Markdown; plain text from before the editor reads as-is. */
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  "aria-label"?: string;
  className?: string;
  /** For a field among many (a board card): shorter, toolbar only while the field is in use. */
  compact?: boolean;
  /** Typing @ offers cards to mention. Off for text players read: they cannot open the GM's cards. */
  mentions?: boolean;
}

type MentionAttrs = MentionNodeAttrs & { kind: string };
type Suggest = { items: SearchResultItem[]; command: (attrs: MentionAttrs) => void };

const mentionPicker = new PluginKey("mentionPicker");

const MOD = typeof navigator !== "undefined" && /Mac|iP(hone|ad)/.test(navigator.platform) ? "⌘" : "Ctrl+";

/** Checklist items use the app's own Checkbox instead of a bare input. */
const TaskItemWithCheckbox = TaskItem.extend({
  addNodeView() {
    return ReactNodeViewRenderer(TaskItemView);
  },
}).configure({ nested: true });

function TaskItemView({ node, updateAttributes, editor }: ReactNodeViewProps) {
  return (
    <NodeViewWrapper as="li" data-type="taskItem" data-checked={node.attrs.checked ? "true" : "false"}>
      <span contentEditable={false} className="rich-text-task-check">
        <Checkbox
          checked={node.attrs.checked === true}
          onCheckedChange={(checked) => updateAttributes({ checked: checked === true })}
          disabled={!editor.isEditable}
          aria-label={node.attrs.checked ? "Odznacz" : "Zaznacz jako zrobione"}
        />
      </span>
      <NodeViewContent as="div" className="min-w-0 flex-1" />
    </NodeViewWrapper>
  );
}

/** Markdown editor for notes, with `@` mentions of campaign entities. Loaded lazily. */
export default function RichTextEditor({ value, onChange, placeholder, className, compact, mentions = true, ...aria }: RichTextEditorProps) {
  const { openDrawer } = useDrawer();
  const [suggest, setSuggest] = useState<Suggest | null>(null);
  const [active, setActive] = useState(0);
  const live = useRef({ suggest, active, onChange });
  live.current = { suggest, active, onChange };
  const lastEmitted = useRef(value);

  const extensions = useMemo(() => {
    const index = buildSearchIndex();
    const suggestion: MentionOptions["suggestion"] = {
      char: "@",
      pluginKey: mentionPicker,
      allow: () => mentions,
      items: ({ query }) => {
        const q = query.trim().toLowerCase();
        return (q ? index.filter((item) => item.keywords.includes(q)) : index).slice(0, 7);
      },
      command: ({ editor, range, props }) => {
        editor
          .chain()
          .focus()
          .insertContentAt(range, [
            { type: "mention", attrs: props },
            { type: "text", text: " " },
          ])
          .run();
      },
      render: () => {
        const show = (p: { items: SearchResultItem[]; command: (attrs: MentionNodeAttrs) => void }) => {
          setActive(0);
          setSuggest({ items: p.items, command: p.command });
        };
        return {
          onStart: show,
          onUpdate: show,
          onExit: () => setSuggest(null),
          onKeyDown: ({ event }) => {
            const { suggest: s, active: i } = live.current;
            if (!s) return false;
            const n = Math.max(1, s.items.length);
            if (event.key === "ArrowDown") return setActive((i + 1) % n), true;
            if (event.key === "ArrowUp") return setActive((i - 1 + n) % n), true;
            if (event.key === "Enter" && s.items[i]) return pick(s, s.items[i]), true;
            return false;
          },
        };
      },
    };
    return [...richTextExtensions({ suggestion, placeholder }).filter((e) => e.name !== "taskItem"), TaskItemWithCheckbox];
  }, [placeholder, mentions]);

  const editor = useEditor({
    extensions,
    content: value,
    contentType: "markdown",
    editorProps: {
      attributes: {
        class: "rich-text min-h-[7rem] max-h-[50vh] overflow-y-auto px-3 py-2 outline-none",
        role: "textbox",
        "aria-multiline": "true",
        ...(aria["aria-label"] ? { "aria-label": aria["aria-label"] } : {}),
      },
    },
    onUpdate: ({ editor: e }) => {
      const markdown = toMarkdown(e);
      lastEmitted.current = markdown;
      live.current.onChange(markdown);
    },
  });

  // Escape closes the mention list, not the dialog around the editor: the dialog listens
  // on the document in the capture phase, so this listens on the window, one step earlier.
  useEffect(() => {
    if (!suggest || !editor) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      event.preventDefault();
      exitSuggestion(editor.view, mentionPicker);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [suggest, editor]);

  // Text set from outside (a template, a reset) replaces the document; our own echoes do not.
  useEffect(() => {
    if (!editor || value === lastEmitted.current) return;
    lastEmitted.current = value;
    editor.commands.setContent(value, { contentType: "markdown", emitUpdate: false });
  }, [editor, value]);

  return (
    <div
      className={cn("field rich-text-field relative h-auto flex-col p-0", className)}
      data-compact={compact || undefined}
      onClick={(event) => {
        const chip = (event.target as HTMLElement).closest<HTMLElement>(".rich-text-mention");
        if (!chip?.dataset.id) return;
        openDrawer(mapTypeToDrawerType(chip.dataset.kind ?? ""), chip.dataset.id, chip.dataset.label);
      }}
    >
      {editor && <Toolbar editor={editor} compact={compact} />}
      <EditorContent editor={editor} />
      <MentionDropdown
        isOpen={suggest !== null}
        items={suggest?.items ?? []}
        activeIndex={active}
        onSelect={(item) => suggest && pick(suggest, item)}
      />
    </div>
  );
}

function pick(s: Suggest, item: SearchResultItem) {
  s.command({ id: item.id, label: item.title, kind: item.typeLabel });
}

/** Compact drops strikethrough, headings and undo/redo; `## ` and the keyboard shortcuts still work. */
function Toolbar({ editor, compact }: { editor: Editor; compact?: boolean }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      strike: e.isActive("strike"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullet: e.isActive("bulletList"),
      ordered: e.isActive("orderedList"),
      task: e.isActive("taskList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });
  const run = () => editor.chain().focus();

  return (
    <div role="toolbar" aria-label="Formatowanie" className="flex flex-wrap items-center gap-0.5 border-b border-border/60 px-1 py-1">
      <Tool label="Pogrubienie" keys={`${MOD}B`} active={state.bold} onRun={() => run().toggleBold().run()}>
        <Bold />
      </Tool>
      <Tool label="Kursywa" keys={`${MOD}I`} active={state.italic} onRun={() => run().toggleItalic().run()}>
        <Italic />
      </Tool>
      {!compact && (
        <>
          <Tool label="Przekreślenie" keys={`${MOD}Shift+S`} active={state.strike} onRun={() => run().toggleStrike().run()}>
            <Strikethrough />
          </Tool>
          <Divider />
          <Tool label="Nagłówek" keys="## " active={state.h2} onRun={() => run().toggleHeading({ level: 2 }).run()}>
            <Heading2 />
          </Tool>
          <Tool label="Podtytuł" keys="### " active={state.h3} onRun={() => run().toggleHeading({ level: 3 }).run()}>
            <Heading3 />
          </Tool>
        </>
      )}
      <Divider />
      <Tool label="Lista" keys="- " active={state.bullet} onRun={() => run().toggleBulletList().run()}>
        <List />
      </Tool>
      <Tool label="Lista numerowana" keys="1. " active={state.ordered} onRun={() => run().toggleOrderedList().run()}>
        <ListOrdered />
      </Tool>
      <Tool label="Lista zadań" keys="[ ] " active={state.task} onRun={() => run().toggleTaskList().run()}>
        <ListChecks />
      </Tool>
      <Tool label="Cytat" keys="> " active={state.quote} onRun={() => run().toggleBlockquote().run()}>
        <Quote />
      </Tool>
      <LinkTool editor={editor} active={state.link} />
      {!compact && (
        <>
          <span aria-hidden className="ml-auto" />
          <Tool label="Cofnij" keys={`${MOD}Z`} disabled={!state.canUndo} onRun={() => run().undo().run()}>
            <Undo2 />
          </Tool>
          <Tool label="Ponów" keys={`${MOD}Shift+Z`} disabled={!state.canRedo} onRun={() => run().redo().run()}>
            <Redo2 />
          </Tool>
        </>
      )}
    </div>
  );
}

function Divider() {
  return <span aria-hidden className="mx-1 h-4 w-px bg-border" />;
}

function Tool({ label, keys, active, disabled, onRun, children }: {
  label: string;
  keys: string;
  active?: boolean;
  disabled?: boolean;
  onRun: () => void;
  children: ReactNode;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          // Keep the text selection: the editor would lose it on mousedown.
          onMouseDown={(e) => e.preventDefault()}
          onClick={onRun}
          className="aria-pressed:bg-secondary aria-pressed:text-highlight"
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {label} <span className="text-muted-foreground">{keys}</span>
      </TooltipContent>
    </Tooltip>
  );
}

function LinkTool({ editor, active }: { editor: Editor; active: boolean }) {
  const [open, setOpen] = useState(false);
  const [href, setHref] = useState("");

  const apply = () => {
    const chain = editor.chain().focus().extendMarkRange("link");
    // setLink refuses addresses the link extension does not allow (javascript: and the like).
    (href.trim() ? chain.setLink({ href: href.trim() }) : chain.unsetLink()).run();
    setOpen(false);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (next) setHref((editor.getAttributes("link").href as string | undefined) ?? "");
        setOpen(next);
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Link"
              aria-pressed={active}
              onMouseDown={(e) => e.preventDefault()}
              className="aria-pressed:bg-secondary aria-pressed:text-highlight"
            >
              <Link2 />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>Link</TooltipContent>
      </Tooltip>
      <PopoverContent className="w-80 space-y-2 p-3">
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply();
          }}
        >
          <Input value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://…" aria-label="Adres linku" />
          <Button type="submit" size="sm">
            {href.trim() ? "Zapisz" : "Usuń"}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  );
}
