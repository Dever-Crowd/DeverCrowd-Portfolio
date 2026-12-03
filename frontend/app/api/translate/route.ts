import { NextRequest, NextResponse } from "next/server";

const translationCache = new Map<string, string>();
const MAX_CACHE_SIZE = 2000;

async function translateSingle(text: string, target: string): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return text;

  const cacheKey = `${target}:${trimmed}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return cached;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
      target
    )}&dt=t&q=${encodeURIComponent(trimmed)}`;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    });

    if (!res.ok) return text;

    const data = await res.json();
    if (!Array.isArray(data) || !Array.isArray(data[0])) return text;

    const translated = data[0]
      .map((part: unknown) => (Array.isArray(part) && typeof part[0] === "string" ? part[0] : ""))
      .join("")
      .trim();

    if (!translated) return text;

    if (translationCache.size >= MAX_CACHE_SIZE) {
      const firstKey = translationCache.keys().next().value;
      if (firstKey) translationCache.delete(firstKey);
    }
    translationCache.set(cacheKey, translated);

    return translated;
  } catch {
    return text;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const texts: string[] = Array.isArray(body?.texts)
      ? body.texts.filter((t: unknown): t is string => typeof t === "string" && t.trim().length > 0)
      : [];
    const target = typeof body?.target === "string" && body.target.trim() ? body.target.trim() : "ar";

    if (texts.length === 0) {
      return NextResponse.json({ translations: {} });
    }

    const uniqueTexts = Array.from(new Set(texts)).slice(0, 100);
    const results = await Promise.all(
      uniqueTexts.map(async (text) => [text, await translateSingle(text, target)] as const)
    );

    return NextResponse.json({
      translations: Object.fromEntries(results),
    });
  } catch {
    return NextResponse.json({ translations: {} }, { status: 200 });
  }
}
