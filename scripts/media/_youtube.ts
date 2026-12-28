// What YouTube's public embed lookup (oEmbed) says about a video: who posted
// it, its shape, and whether it may be embedded. It does not give the length.
// Do not read the video's web page for that: YouTube blocks scripts that do.
export interface YouTubeInfo {
  id: string;
  ok: boolean;          // public and allowed to be embedded
  title: string;
  channel: string;
  aspect: "16:9" | "4:3" | "9:16";
}

export async function youtubeInfo(id: string): Promise<YouTubeInfo> {
  // Asking about the /shorts/ address is what makes YouTube report upright videos as upright.
  const about = encodeURIComponent(`https://www.youtube.com/shorts/${id}`);
  const card = await fetch(`https://www.youtube.com/oembed?format=json&url=${about}`);
  // 400, 401, 403 and 404 are answers about the video; anything else says nothing about it.
  if (!card.ok && ![400, 401, 403, 404].includes(card.status)) {
    throw new Error(`YouTube answered ${card.status}; try again later`);
  }
  const info = card.ok ? await card.json() : {};
  const ratio = info.width / info.height;
  return {
    id,
    ok: card.ok,
    title: info.title ?? "",
    channel: info.author_name ?? "",
    aspect: ratio < 1 ? "9:16" : ratio < 1.5 ? "4:3" : "16:9",
  };
}
