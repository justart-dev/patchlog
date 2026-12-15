import { NextResponse } from "next/server";
import { getRecentPatchesWithContent } from "@/lib/patches";
import { buildCanonicalUrl, SITE_BRAND_NAME, SITE_URL, stripHtml } from "@/lib/site";
import { replaceEnglishTitles } from "@/app/utils/textReplacer";

export const revalidate = 600;

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const patches = await getRecentPatchesWithContent(25).catch(() => []);
  const feedUrl = buildCanonicalUrl("/feed.xml");
  const lastBuildDate =
    patches[0]?.published_at
      ? new Date(patches[0].published_at).toUTCString()
      : new Date().toUTCString();

  const itemsXml = patches
    .map((patch: any) => {
      const link = buildCanonicalUrl(`/patch/${patch.id}`);
      const title = escapeXml(replaceEnglishTitles(patch.title));
      const summary = escapeXml(
        stripHtml(patch.translated_ko || patch.content || "").slice(0, 320)
      );
      const pubDate = new Date(patch.published_at).toUTCString();
      const sourceTag = patch.url
        ? `<source url="${escapeXml(patch.url)}">Steam / Marvel Rivals</source>`
        : "";

      return [
        "    <item>",
        `      <title>${title}</title>`,
        `      <link>${escapeXml(link)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(link)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <description>${summary}</description>`,
        sourceTag ? `      ${sourceTag}` : "",
        "    </item>",
      ]
        .filter(Boolean)
        .join("\n");
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE_BRAND_NAME} (패치로그) — 마블 라이벌즈 한글 패치노트`)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml("마블 라이벌즈 최신 패치노트, 히어로 밸런스 변경, 시즌 업데이트를 한국어로 빠르게 정리해 제공합니다.")}</description>
    <language>ko-KR</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>
`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}
