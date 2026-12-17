import type { FileState } from "../state/reducer";

/**
 * Build a single srcdoc from the workspace files by inlining linked CSS/JS.
 * Built from events (not the disk) so replays show the page as it was.
 * The page's CSP meta tag is removed because inlined code would violate it;
 * the iframe sandbox (scripts only, no same-origin) provides isolation instead.
 */
export function buildPreview(files: Record<string, FileState>): string | null {
  const html = files["index.html"]?.content;
  if (!html) return null;
  let out = html.replace(/<meta[^>]+http-equiv=["']?Content-Security-Policy["']?[^>]*>/gi, "");
  out = out.replace(/<link\b[^>]*href=["']([^"']+\.css)["'][^>]*>/gi, (tag, href: string) => {
    const f = files[href.replace(/^\.?\//, "")];
    return f ? `<style>\n${f.content.replace(/<\/style/gi, "<\\/style")}\n</style>` : tag;
  });
  out = out.replace(/<script\b[^>]*src=["']([^"']+\.js)["'][^>]*>\s*<\/script>/gi, (tag, src: string) => {
    const f = files[src.replace(/^\.?\//, "")];
    return f ? `<script>\n${f.content.replace(/<\/script/gi, "<\\/script")}\n</script>` : tag;
  });
  return out;
}
