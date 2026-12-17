import { IMPORT_LIMITS, type ImportedFile } from "@shared/types";
import { utf8Bytes, workspacePathError } from "@shared/validate";

// "Open project": reads a folder the boss picked, in the page, and keeps the
// files the team can work on. Nothing is uploaded anywhere but the app's own
// server, and the boss's folder is only read, never changed.

/** Folders that are never part of the site itself (tools, dependencies). */
const IGNORED_DIRS = new Set(["node_modules", "bower_components", "__pycache__", "venv"]);
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|bmp|ico|tiff?)$/i;
const FONT_EXT = /\.(woff2?|ttf|otf|eot)$/i;

export interface FolderRead {
  /** The picked folder's name. */
  name: string;
  files: ImportedFile[];
  /** Files the team can't use, with the reason. They stay in the boss's folder. */
  skipped: { path: string; reason: string }[];
  /** Files in hidden folders and dependency folders, left out without a mention. */
  ignored: number;
  /** Why the folder can't be opened at all. */
  error?: string;
}

const depth = (p: string) => p.split("/").length;

export async function readFolder(list: ArrayLike<File>): Promise<FolderRead> {
  const all = Array.from(list);
  const rel = (f: File) => (f.webkitRelativePath || f.name).replace(/\\/g, "/");
  // A folder pick gives "my-site/css/style.css": drop the folder's own name.
  const first = all.length ? rel(all[0]) : "";
  const top = first.includes("/") && all.every((f) => rel(f).startsWith(`${first.split("/")[0]}/`)) ? first.split("/")[0] : "";
  const name = top || "project";
  const out: FolderRead = { name, files: [], skipped: [], ignored: 0 };

  const entries: { file: File; path: string }[] = [];
  for (const file of all) {
    const path = top ? rel(file).slice(top.length + 1) : rel(file);
    const parts = path.split("/");
    if (parts.some((seg) => seg.startsWith(".")) || parts.slice(0, -1).some((seg) => IGNORED_DIRS.has(seg))) {
      out.ignored++;
      continue;
    }
    entries.push({ file, path });
  }
  // Top-level files first (index.html first of all), so the limits cut deep files, not the page itself.
  entries.sort((a, b) => (a.path === "index.html" ? -1 : b.path === "index.html" ? 1 : depth(a.path) - depth(b.path) || a.path.localeCompare(b.path)));

  let total = 0;
  for (const { file, path } of entries) {
    const bad = workspacePathError(path);
    if (bad) {
      out.skipped.push({ path, reason: IMAGE_EXT.test(path) ? "image" : FONT_EXT.test(path) ? "font" : bad });
      continue;
    }
    if (file.size > IMPORT_LIMITS.maxFileBytes) {
      out.skipped.push({ path, reason: `over ${IMPORT_LIMITS.maxFileBytes / 1024} KB` });
      continue;
    }
    if (out.files.length >= IMPORT_LIMITS.maxFiles) {
      out.skipped.push({ path, reason: `over the ${IMPORT_LIMITS.maxFiles}-file limit` });
      continue;
    }
    const content = await file.text();
    const bytes = utf8Bytes(content);
    if (total + bytes > IMPORT_LIMITS.maxTotalBytes) {
      out.skipped.push({ path, reason: `over the ${IMPORT_LIMITS.maxTotalBytes / 1024 / 1024} MB total` });
      continue;
    }
    total += bytes;
    out.files.push({ path, content });
  }

  if (!out.files.some((f) => f.path === "index.html")) {
    out.error = `There's no index.html at the top of "${name}". Pick the folder that has the site's index.html in it.`;
  }
  return out;
}

/** "3 images, 2 fonts and 1 other file" */
export function describeSkipped(skipped: FolderRead["skipped"]): string {
  const counts = new Map<string, number>();
  for (const s of skipped) {
    const kind = s.reason === "image" ? "image" : s.reason === "font" ? "font" : "other file";
    counts.set(kind, (counts.get(kind) ?? 0) + 1);
  }
  const parts = [...counts.entries()].map(([k, n]) => `${n} ${k}${n === 1 ? "" : "s"}`);
  return parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : (parts[0] ?? "");
}
