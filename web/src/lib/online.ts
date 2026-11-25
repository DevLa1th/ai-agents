/**
 * True in the online build (npm run build:online). There is no server: the
 * team runs inside this page with the simulated brain, Team notes are kept in
 * this browser, and downloads go through the host page (claude.ai).
 */
export const ONLINE = import.meta.env.MODE === "online";

interface DownloadsApi {
  save(req: { filename: string; data: Blob | string }): Promise<{ status: "saved" | "delivered" }>;
}

declare global {
  interface Window {
    /** Provided by claude.ai when the page is published there as an artifact. */
    claude?: { use(name: string): Promise<unknown> };
  }
}

let downloads: Promise<DownloadsApi | null> | null = null;

/** The host's save-a-file service, or null where there is none. */
export function hostDownloads(): Promise<DownloadsApi | null> {
  downloads ??= (window.claude?.use("downloads") as Promise<DownloadsApi | null> | undefined)?.catch(() => null) ?? Promise.resolve(null);
  return downloads;
}

/** File types the host lets a page save (styles.css and script.js are not among them; the .zip has them). */
const HOST_TYPES = new Set(["txt", "json", "md", "html", "svg", "zip", "csv", "png", "jpg", "jpeg", "pdf"]);

export function canSave(filename: string): boolean {
  return !ONLINE || HOST_TYPES.has(filename.split(".").pop()?.toLowerCase() ?? "");
}
