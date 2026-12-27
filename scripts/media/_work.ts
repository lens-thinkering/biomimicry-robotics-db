// Shared types and paths for the picture scripts. Working files (search cache,
// previews, contact sheets, picks) live in a folder outside the repo, given as
// the first argument to each script.
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

export interface Candidate {
  n: number; // number shown on the contact sheet
  id: string; // stable id, e.g. "inat:123"
  source: "inaturalist" | "commons" | "paper";
  about: string; // what was searched for
  title: string; // title or figure caption from the source
  credit: string;
  license: string;
  sourceUrl: string;
  fullUrl: string;
  width?: number;
  height?: number;
}

export interface Pick {
  n?: number; // a candidate…
  svg?: string; // …or our own diagram: file name in public/media/<slug>/
  place: string; // "lead" | "more" | "insight:<index>"
  name?: string; // file name for the saved picture, e.g. "toe-close-up"
  kind: "photo" | "diagram" | "micrograph";
  alt: string;
  caption: string;
  crop?: [number, number, number, number]; // left, top, width, height as fractions of the picture
}

export interface Picks {
  slug: string;
  picks: Pick[];
  photoUrls?: { system: string; url: string }[]; // pages with photos we can't copy
  need?: string[]; // better search terms, when nothing fits
  note?: string;
}

export function workDir(): string {
  const dir = process.argv[2];
  if (!dir) {
    console.error("Give a working folder outside the repo as the first argument.");
    process.exit(1);
  }
  mkdirSync(dir, { recursive: true });
  return resolve(dir);
}

export const readJson = <T>(file: string, fallback: T): T =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : fallback;

export const candidatesFile = (work: string, slug: string) => join(work, "candidates", `${slug}.json`);
export const picksFile = (work: string, slug: string) => join(work, "picks", `${slug}.json`);
