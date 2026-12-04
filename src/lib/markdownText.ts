import { Lexer, type Token } from "marked";

/**
 * Notes are stored as Markdown (old plain-text notes read as Markdown unchanged).
 * Previews, snippets and recaps show them as plain text: formatting marks go,
 * the words, line structure and mention tokens stay.
 */
export function markdownToPlainText(markdown: string): string {
  if (!markdown) return "";
  const tokens = new Lexer({ gfm: true, breaks: true }).lex(markdown);
  return blocks(tokens, "\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

function blocks(tokens: Token[], separator = "\n"): string {
  return tokens
    .map(block)
    .filter((t) => t !== "")
    .join(separator);
}

function block(token: Token): string {
  switch (token.type) {
    case "space":
    case "hr":
      return "";
    case "list":
      return token.items.map((item: Token & { tokens: Token[] }) => blocks(item.tokens)).join("\n");
    case "table":
      return [token.header, ...token.rows]
        .map((row: { tokens: Token[] }[]) => row.map((cell) => inline(cell.tokens)).join(" "))
        .join("\n");
    case "code":
      return token.text;
    case "html":
      return stripTags(token.text);
    default:
      return "tokens" in token && token.tokens ? (token.type === "blockquote" ? blocks(token.tokens) : inline(token.tokens)) : "text" in token ? token.text : "";
  }
}

function inline(tokens: Token[]): string {
  return tokens
    .map((t) => {
      if (t.type === "br") return "\n";
      if (t.type === "html") return stripTags(t.text);
      if (t.type === "image") return t.text;
      if ("tokens" in t && t.tokens) return inline(t.tokens);
      return "text" in t ? decodeEntities(t.text) : "";
    })
    .join("");
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, "");
}

// marked escapes these in inline text; previews render through React, which escapes them again.
function decodeEntities(text: string): string {
  return text.replace(/&(amp|lt|gt|quot|#39);/g, (_, e: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', "#39": "'" })[e] ?? _);
}
