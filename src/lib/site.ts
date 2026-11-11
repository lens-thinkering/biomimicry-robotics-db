// Small shared helpers for pages/components.

// Astro's BASE_URL may or may not end in "/" depending on `base` and
// `trailingSlash` config — normalise once so callers never have to care.
const BASE = import.meta.env.BASE_URL.replace(/\/?$/, "/");

/**
 * Prefix a site-relative path with the configured `base` (needed when the site
 * is served from a sub-path, e.g. GitHub Pages project sites). Absolute URLs
 * (`https://…`, `//…`) pass through untouched.
 *
 *   url()                  -> "/repo/"
 *   url("entry/gecko")     -> "/repo/entry/gecko"
 *   url("/media/x.svg")    -> "/repo/media/x.svg"
 */
export function url(path = ""): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith("//")) return path;
  return BASE + path.replace(/^\//, "");
}

interface MediaLike {
  kind: string;
  src: string;
}

interface RelatableEntry {
  slug: string;
  data: {
    commonName: string;
    mechanisms: string[];
    subfields: string[];
    relatedSlugs: string[];
  };
}

export interface Related<E> {
  entry: E;
  /** true = hand-picked via `relatedSlugs`; false = derived from overlap. */
  curated: boolean;
  /** Shared mechanisms/subfields that explain the link (empty for curated). */
  shared: string[];
}

/**
 * "See also" list: hand-curated `relatedSlugs` first (always kept), then
 * auto-suggested entries ranked by overlap until `limit` is reached.
 *
 * Score = 2 × shared mechanisms + 1 × shared subfields. A suggestion needs at
 * least one shared mechanism or two shared subfields — sharing a single broad
 * subfield (e.g. "locomotion") is too weak a signal on its own.
 */
export function relatedEntries<E extends RelatableEntry>(
  entry: E,
  all: E[],
  limit = 4
): Related<E>[] {
  const bySlug = new Map(all.map((e) => [e.slug, e]));
  const out: Related<E>[] = [];
  const seen = new Set<string>([entry.slug]);

  for (const s of entry.data.relatedSlugs) {
    const e = bySlug.get(s);
    if (e && !seen.has(s)) {
      out.push({ entry: e, curated: true, shared: [] });
      seen.add(s);
    }
  }

  const mechs = new Set(entry.data.mechanisms);
  const subs = new Set(entry.data.subfields);
  const candidates = all
    .filter((e) => !seen.has(e.slug))
    .map((e) => {
      const m = e.data.mechanisms.filter((x) => mechs.has(x));
      const s = e.data.subfields.filter((x) => subs.has(x));
      return { e, m, s, score: 2 * m.length + s.length };
    })
    .filter((c) => c.m.length >= 1 || c.s.length >= 2)
    .sort((a, b) => b.score - a.score || a.e.data.commonName.localeCompare(b.e.data.commonName));

  for (const c of candidates) {
    if (out.length >= limit) break;
    out.push({ entry: c.e, curated: false, shared: [...c.m, ...c.s] });
  }
  return out;
}

/** The media item used as an entry's thumbnail / hero image (stills only). */
export function heroMedia<M extends MediaLike>(media: M[]): M | undefined {
  return media.find((m) => ["photo", "micrograph", "diagram"].includes(m.kind));
}
