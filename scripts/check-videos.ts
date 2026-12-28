// Ask YouTube whether every video in the database is still up, still allowed to
// be embedded, and still has the title and channel we show.
//
// Run: npm run check:videos
// Exits non-zero if a video can no longer be played on the site.
import { allVideos, entrySchema } from "../schema/entry.schema";
import { readAllEntries } from "./_entries";
import { youtubeInfo } from "./media/_youtube";

const videos = readAllEntries().flatMap((e) => {
  const entry = entrySchema.parse(e.data);
  return allVideos(entry).map((v) => ({ slug: entry.slug, ...v }));
});

let broken = 0;
for (let i = 0; i < videos.length; i += 8) {
  await Promise.all(videos.slice(i, i + 8).map(async (v) => {
    const now = await youtubeInfo(v.youtube);
    if (!now.ok) {
      broken++;
      console.error(`✖ ${v.slug}: "${v.title}" (${v.youtube}) can't be played here any more`);
    } else if (now.title.trim() !== v.title || now.channel.trim() !== v.credit) {
      console.warn(`⚠ ${v.slug}: ${v.youtube} is now "${now.title}" by ${now.channel}`);
    }
  }));
}
console.log(`\nChecked ${videos.length} videos, ${broken} broken.`);
if (broken) process.exitCode = 1;
