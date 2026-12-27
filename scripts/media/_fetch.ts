// Polite, cached downloads: one request at a time per site, with a pause
// between requests and a longer wait when a site says it is busy.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const HEADERS = { "User-Agent": "Mozilla/5.0 (compatible; open-image-finder/1.0)" };
const PAUSE_MS: Record<string, number> = {
  "commons.wikimedia.org": 700,
  "en.wikipedia.org": 700,
  "upload.wikimedia.org": 400,
  "api.inaturalist.org": 1100,
};
/** Requests, seconds spent and retries per site, printed after a search. */
export const stats: Record<string, { requests: number; seconds: number; retries: number }> = {};
const queues = new Map<string, Promise<unknown>>();
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function get(cacheDir: string, url: string): Promise<Buffer> {
  mkdirSync(cacheDir, { recursive: true });
  const file = join(cacheDir, createHash("sha1").update(url).digest("hex"));
  if (existsSync(file)) return readFileSync(file);

  const host = new URL(url).host;
  const turn = (queues.get(host) ?? Promise.resolve()).then(async () => {
    const stat = (stats[host] ??= { requests: 0, seconds: 0, retries: 0 });
    for (let attempt = 1; ; attempt++) {
      const began = Date.now();
      await sleep(PAUSE_MS[host] ?? 150);
      try {
        const res = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(40_000) });
        const body = Buffer.from(await res.arrayBuffer());
        // Commons turns searches away at busy times. They are only a bonus, so don't wait.
        if (body.includes("cirrussearch-too-busy-error")) throw new Error("400 search is busy");
        const busy = res.status === 429 || res.status >= 500 || /^\{"error":\{"code":"[^"]*(ratelimited|maxlag)/.test(body.subarray(0, 200).toString());
        if (res.ok && !busy) {
          writeFileSync(file, body);
          return body;
        }
        stat.retries++;
        if (!busy || attempt === 5) throw new Error(`${res.status} ${url}`);
        await sleep(Math.max(Number(res.headers.get("retry-after")) * 1000 || 0, attempt * 10_000));
      } catch (e) {
        stat.retries++;
        if (attempt >= 5 || /^4\d\d /.test((e as Error).message)) throw e;
        await sleep(attempt * 3000);
      } finally {
        stat.requests++;
        stat.seconds += (Date.now() - began) / 1000;
      }
    }
  });
  queues.set(host, turn.catch(() => {}));
  return turn;
}

export async function getJson(cacheDir: string, base: string, params: Record<string, string | number>): Promise<any> {
  const url = `${base}?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`;
  return JSON.parse((await get(cacheDir, url)).toString("utf8"));
}
