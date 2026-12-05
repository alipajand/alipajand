import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdown from "highlight.js/lib/languages/markdown";
import plaintext from "highlight.js/lib/languages/plaintext";
import shell from "highlight.js/lib/languages/shell";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

const LANGUAGES = { bash, javascript, json, markdown, plaintext, shell, typescript, xml, yaml };
for (const [name, language] of Object.entries(LANGUAGES)) {
  if (!hljs.getLanguage(name)) hljs.registerLanguage(name, language);
}

const ALIASES: Record<string, string> = { tsx: "typescript", jsx: "javascript" };

const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const resolveCodeLanguage = (lang: string | undefined): string => {
  const name = (lang ?? "").trim().split(/\s+/)[0]?.toLowerCase() ?? "";
  const mapped = ALIASES[name] ?? name;
  return mapped && hljs.getLanguage(mapped) ? mapped : "plaintext";
};

export const highlightCode = (code: string, lang: string | undefined): string =>
  hljs.highlight(code, { language: resolveCodeLanguage(lang), ignoreIllegals: true }).value;

export const renderHighlightedCode = (code: string, lang: string | undefined): string => {
  const language = resolveCodeLanguage(lang);
  const authored = (lang ?? "").trim().split(/\s+/)[0] ?? "";
  const label = /^[a-z0-9+#-]+$/i.test(authored) ? authored.toLowerCase() : language;
  const highlighted = highlightCode(code, language);
  return `<pre><code class="hljs language-${escapeHtml(label)}">${highlighted}</code></pre>\n`;
};
