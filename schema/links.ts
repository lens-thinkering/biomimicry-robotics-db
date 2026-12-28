// Links inside an entry's prose, written the Markdown way: [words](https://…).
// Only the fields named in LINKED_FIELDS are shown with links; everywhere else
// (summaries, captions, search, entries.json) the text has to stay plain.
export const LINKED_FIELDS = ["explanation", "roboticApplication", "transferGap"];

const LINK = /\[([^[\]]+)\]\((https?:\/\/[^\s()]+)\)/g;

export interface TextPart {
  text: string;
  url?: string;
}

/** Split prose into plain text and links, in order. */
export function textParts(prose: string): TextPart[] {
  const parts: TextPart[] = [];
  let end = 0;
  for (const m of prose.matchAll(LINK)) {
    if (m.index > end) parts.push({ text: prose.slice(end, m.index) });
    parts.push({ text: m[1], url: m[2] });
    end = m.index + m[0].length;
  }
  if (end < prose.length) parts.push({ text: prose.slice(end) });
  return parts;
}

/** Looks like a link was meant, but readers would see the brackets. */
export function hasBrokenLink(prose: string): boolean {
  return textParts(prose).some((p) => !p.url && /\]\s*\(|https?:\/\//.test(p.text));
}
