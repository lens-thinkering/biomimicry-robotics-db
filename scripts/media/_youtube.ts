// What YouTube says about a video: who posted it, its shape and length, and
// whether it may be embedded.
export interface YouTubeInfo {
  id: string;
  ok: boolean;          // public and allowed to be embedded
  title: string;
  channel: string;
  channelUrl: string;
  seconds: number;
  aspect: "16:9" | "4:3" | "9:16";
  posted: string;
  description: string;
}

const HEADERS = { "User-Agent": "Mozilla/5.0", "Accept-Language": "en" };

export async function youtubeInfo(id: string): Promise<YouTubeInfo> {
  // Asking about the /shorts/ address is what makes YouTube report upright videos as upright.
  const about = encodeURIComponent(`https://www.youtube.com/shorts/${id}`);
  const card = await fetch(`https://www.youtube.com/oembed?format=json&url=${about}`, { headers: HEADERS });
  const info = card.ok ? await card.json() : {};
  const page = await (await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, { headers: HEADERS })).text();
  const find = (pattern: RegExp) => pattern.exec(page)?.[1] ?? "";
  const ratio = info.width / info.height;
  return {
    id,
    ok: card.ok && find(/"playableInEmbed":(true|false)/) !== "false",
    title: info.title ?? "",
    channel: info.author_name ?? "",
    channelUrl: info.author_url ?? "",
    seconds: Number(find(/"lengthSeconds":"(\d+)"/)),
    aspect: ratio < 1 ? "9:16" : ratio < 1.5 ? "4:3" : "16:9",
    posted: find(/"publishDate":"([^"T]+)/),
    description: JSON.parse(`"${find(/"shortDescription":"((?:[^"\\]|\\.)*)"/)}"`),
  };
}
