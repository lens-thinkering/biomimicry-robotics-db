// Image licences the site accepts: public domain, CC0, CC BY and CC BY-SA.
// Non-commercial (NC) and no-derivatives (ND) licences are not accepted.

export const OPEN_LICENSE =
  /^(Public domain|CC0-1\.0|CC-BY(-SA)?-(1\.0|2\.0|2\.1|2\.5|3\.0|4\.0)(-[A-Z]{2,4})?)$/;

/** Link to the licence text, which CC BY and CC BY-SA ask us to give. */
export function licenseUrl(id: string): string | undefined {
  if (id === "CC0-1.0") return "https://creativecommons.org/publicdomain/zero/1.0/";
  const m = id.match(/^CC-(BY(?:-SA)?)-(\d\.\d)(?:-([A-Z]{2,4}))?$/);
  if (!m) return undefined; // public domain has no licence text
  const port = m[3] ? `${m[3].toLowerCase()}/` : "";
  return `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/${port}`;
}

/** "CC-BY-SA-4.0" -> "CC BY-SA 4.0" */
export function licenseLabel(id: string): string {
  return id.replace(/^CC-/, "CC ").replace(/^CC0-/, "CC0 ").replace(/-(\d)/, " $1");
}
