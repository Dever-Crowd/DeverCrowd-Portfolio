/**
 * Validates that a user-supplied external URL uses http: or https: only.
 * Blocks javascript:, data:, vbscript:, and malformed URLs.
 */
export function safeExternalUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Defense-in-depth HTML sanitizer for rendered rich-text blog bodies.
 * Strips executable tags, inline event handlers, and unsafe URI schemes.
 */
export function sanitizeRichHtml(html: string | null | undefined): string {
  if (!html || typeof html !== "string") return "";

  return html
    // Remove script, style, iframe, object, embed, form, base, meta tags
    .replace(/<(script|style|iframe|object|embed|base|meta)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/?(script|style|iframe|object|embed|form|base|meta|link)\b[^>]*>/gi, "")
    // Remove inline event handlers (onClick, onError, onLoad, etc.)
    .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Neutralize javascript:, vbscript:, and data:text/html in href/src attributes
    .replace(
      /(\s(?:href|src)\s*=\s*["']?)\s*(?:javascript:|vbscript:|data:text\/html)/gi,
      "$1#blocked-"
    );
}
