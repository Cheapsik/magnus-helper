import { Fragment, useMemo, type ReactNode } from "react";
import { Lexer, type Token, type Tokens } from "marked";
import { useDrawer } from "@/context/DrawerContext";
import { mapTypeToDrawerType } from "@/components/mention/mentionUtils";
import { cn } from "@/lib/utils";

/**
 * Stored Markdown (notes, cheat sheets, materials) shown formatted, built as React elements:
 * no `innerHTML`, so raw HTML in the text shows as text and only http(s) links become links.
 * Markup and class names match the editor's content, so it looks the same as while editing.
 * `mentions="link"` makes mentions open the card in the drawer (GM pages, inside DrawerProvider);
 * `"label"` shows just the name (pages for players, who cannot open the GM's cards).
 */
export function MarkdownView({ markdown, mentions = "link", className }: { markdown: string; mentions?: "link" | "label"; className?: string }) {
  const tokens = useMemo(() => new Lexer({ gfm: true, breaks: true }).lex(markdown ?? ""), [markdown]);
  return <div className={cn("rich-text", className)}>{blocks(tokens, mentions)}</div>;
}

type MentionMode = "link" | "label";
const MENTION = /@\[([^:\]]+):([^:\]]+):([^\]]+)\]/g;

function blocks(tokens: Token[], m: MentionMode): ReactNode[] {
  return tokens.map((t, i) => <Fragment key={i}>{block(t, m)}</Fragment>);
}

function block(t: Token, m: MentionMode): ReactNode {
  switch (t.type) {
    case "space":
      return null;
    case "paragraph":
      return <p>{inline(t.tokens ?? [], m)}</p>;
    case "heading":
      return t.depth <= 2 ? <h2>{inline(t.tokens ?? [], m)}</h2> : <h3>{inline(t.tokens ?? [], m)}</h3>;
    case "list":
      return list(t as Tokens.List, m);
    case "blockquote":
      return <blockquote>{blocks(t.tokens ?? [], m)}</blockquote>;
    case "code":
      return (
        <pre className="whitespace-pre-wrap">
          <code>{t.text}</code>
        </pre>
      );
    case "hr":
      return <hr className="border-border" />;
    case "text":
      return "tokens" in t && t.tokens ? inline(t.tokens, m) : mentionText(t.text, m);
    default:
      // Raw HTML, tables and anything else: the source as plain text.
      return <p className="whitespace-pre-line">{t.raw.trim()}</p>;
  }
}

/**
 * A task list right after a plain one (or the other way round) reads as one Markdown list; it is
 * split back into runs of the same kind, as the editor shows them.
 */
function list(t: Tokens.List, m: MentionMode): ReactNode {
  const runs: Tokens.ListItem[][] = [];
  for (const item of t.items) {
    const run = runs.at(-1);
    if (run && Boolean(run[0].task) === Boolean(item.task)) run.push(item);
    else runs.push([item]);
  }
  let number = typeof t.start === "number" ? t.start : 1;
  return runs.map((run, r) => {
    const start = number;
    number += run.length;
    const items = run.map((item, i) => {
      const content = blocks(item.tokens.filter((x) => x.type !== "checkbox"), m);
      return item.task ? (
        <li key={i} data-type="taskItem" data-checked={item.checked ? "true" : "false"}>
          <label className="rich-text-task-check">
            <input type="checkbox" checked={Boolean(item.checked)} disabled aria-label={item.checked ? "Zrobione" : "Do zrobienia"} />
          </label>
          <div>{content}</div>
        </li>
      ) : (
        <li key={i}>{content}</li>
      );
    });
    if (run[0].task) return <ul key={r} data-type="taskList">{items}</ul>;
    return t.ordered ? <ol key={r} start={start !== 1 ? start : undefined}>{items}</ol> : <ul key={r}>{items}</ul>;
  });
}

function inline(tokens: Token[], m: MentionMode): ReactNode[] {
  return tokens.map((t, i) => {
    let node: ReactNode;
    switch (t.type) {
      case "checkbox":
        return null;
      case "strong":
        node = <strong>{inline(t.tokens ?? [], m)}</strong>;
        break;
      case "em":
        node = <em>{inline(t.tokens ?? [], m)}</em>;
        break;
      case "del":
        node = <s>{inline(t.tokens ?? [], m)}</s>;
        break;
      case "codespan":
        node = <code>{t.text}</code>;
        break;
      case "br":
        node = <br />;
        break;
      case "link":
        node = /^https?:\/\//i.test(t.href) ? (
          <a href={t.href} target="_blank" rel="noopener noreferrer">
            {inline(t.tokens ?? [], m)}
          </a>
        ) : (
          inline(t.tokens ?? [], m)
        );
        break;
      case "image":
        node = t.text;
        break;
      case "html":
        node = t.raw;
        break;
      default:
        node = "tokens" in t && t.tokens ? inline(t.tokens, m) : "text" in t ? mentionText(t.text, m) : t.raw;
    }
    return <Fragment key={i}>{node}</Fragment>;
  });
}

/** Plain text with the app's `@[kind:id:label]` mention tokens turned into chips. */
function mentionText(text: string, m: MentionMode): ReactNode {
  if (!text.includes("@[")) return text;
  const out: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(MENTION)) {
    const [raw, kind, id, label] = match;
    out.push(text.slice(last, match.index));
    out.push(m === "link" ? <MentionLink key={match.index} kind={kind} id={id} label={label} /> : <span key={match.index} className="font-medium">{label}</span>);
    last = match.index + raw.length;
  }
  out.push(text.slice(last));
  return out;
}

function MentionLink({ kind, id, label }: { kind: string; id: string; label: string }) {
  const { openDrawer } = useDrawer();
  return (
    <button type="button" className="rich-text-mention" data-kind={kind} onClick={() => openDrawer(mapTypeToDrawerType(kind), id, label)}>
      @{label}
    </button>
  );
}

