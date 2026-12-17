import { promises as fs } from "node:fs";
import path from "node:path";

const ALLOWED_EXT = new Set([".html", ".css", ".js", ".md", ".json", ".txt", ".svg"]);
const MAX_FILE_BYTES = 256 * 1024;
const MAX_FILES = 100;

/**
 * The only folder agents can touch. Every path an agent supplies is untrusted:
 * it is normalized, must stay inside the root, and may not point at hidden
 * files, unusual extensions, or through symlinks.
 */
export class Workspace {
  constructor(readonly root: string) {}

  resolve(rel: string): string {
    if (typeof rel !== "string" || rel.length === 0 || rel.length > 200) throw new Error("Invalid path");
    if (rel.includes("\0")) throw new Error("Invalid path");
    if (path.isAbsolute(rel) || /^[a-zA-Z]:/.test(rel)) throw new Error("Absolute paths are not allowed");
    const clean = rel.replace(/\\/g, "/");
    if (!/^[\w\-./ ]+$/.test(clean)) throw new Error("Path contains unsupported characters");
    if (clean.split("/").some((seg) => seg.startsWith("."))) throw new Error("Hidden files and '..' are not allowed");
    if (!ALLOWED_EXT.has(path.extname(clean).toLowerCase())) throw new Error(`Only ${[...ALLOWED_EXT].join(", ")} files are allowed`);
    const target = path.resolve(this.root, clean);
    const relative = path.relative(this.root, target);
    if (relative.startsWith("..") || path.isAbsolute(relative)) throw new Error("Path escapes the workspace");
    return target;
  }

  /** Canonicalize the parent dir to defeat symlinks pointing outside the root. */
  private async assertRealInside(target: string) {
    const realRoot = await fs.realpath(this.root);
    const realParent = await fs.realpath(path.dirname(target));
    const rel = path.relative(realRoot, realParent);
    if (rel.startsWith("..") || path.isAbsolute(rel)) throw new Error("Path escapes the workspace");
  }

  async write(rel: string, content: string): Promise<string> {
    if (Buffer.byteLength(content, "utf8") > MAX_FILE_BYTES) throw new Error("File too large (256 KB max)");
    const target = this.resolve(rel);
    const existing = await this.list();
    if (!existing.includes(this.normalize(rel)) && existing.length >= MAX_FILES) throw new Error("Too many files in workspace");
    await fs.mkdir(path.dirname(target), { recursive: true });
    await this.assertRealInside(target);
    await fs.writeFile(target, content, "utf8");
    return this.normalize(rel);
  }

  async read(rel: string): Promise<string | null> {
    const target = this.resolve(rel);
    try {
      await this.assertRealInside(target);
      return await fs.readFile(target, "utf8");
    } catch {
      return null;
    }
  }

  async list(): Promise<string[]> {
    const out: string[] = [];
    const walk = async (dir: string) => {
      let entries;
      try {
        entries = await fs.readdir(dir, { withFileTypes: true });
      } catch {
        return;
      }
      for (const e of entries) {
        if (e.name.startsWith(".") || e.isSymbolicLink()) continue;
        const full = path.join(dir, e.name);
        if (e.isDirectory()) await walk(full);
        else out.push(path.relative(this.root, full).replace(/\\/g, "/"));
      }
    };
    await walk(this.root);
    return out.sort((a, b) => a.localeCompare(b, "en"));
  }

  async clear() {
    await fs.rm(this.root, { recursive: true, force: true });
    await fs.mkdir(this.root, { recursive: true });
  }

  normalize(rel: string): string {
    return path.posix.normalize(rel.replace(/\\/g, "/"));
  }
}
