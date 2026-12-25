import { NextRequest, NextResponse } from "next/server";
import { getAllTranslatedPatches, getPatch, getPatches } from "@/lib/patches";
import { getTierList } from "@/lib/tier-list-source";
import { buildHeroPatchHistory, getHeroProfile } from "@/lib/hero-patches";
import type { Tier, TierHero } from "@/lib/tier-list";
import {
  buildHeroHistoryMarkdown,
  buildMarkdown404,
  buildPatchDetailMarkdown,
  buildPatchListMarkdown,
  buildSiteOverviewMarkdown,
  buildTierListMarkdown,
} from "@/lib/markdown";

export const runtime = "nodejs";

const COMMON_HEADERS = {
  "Vary": "Accept, Accept-Encoding",
  "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
};

function markdownResponse(body: string, status = 200) {
  return new NextResponse(body, {
    status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      ...COMMON_HEADERS,
    },
  });
}

export async function GET(req: NextRequest) {
  const rawPath =
    req.headers.get("x-markdown-path") ||
    new URL(req.url).searchParams.get("path") ||
    req.nextUrl.searchParams.get("path") ||
    (() => {
      const h = req.headers.get("x-middleware-rewrite") || req.headers.get("x-matched-path") || "";
      try {
        if (h.includes("path=")) return new URL(h, "http://localhost").searchParams.get("path") || "";
      } catch {}
      return "";
    })() ||
    "/";
  const path = rawPath.split("?")[0]!.split("#")[0]! || "/";

  if (path === "/" || path === "") {
    const patches = await getPatches(5).catch(() => []);
    return markdownResponse(buildSiteOverviewMarkdown(patches as any));
  }

  if (path === "/patch") {
    const patches = await getPatches(100).catch(() => []);
    return markdownResponse(buildPatchListMarkdown(patches as any));
  }

  if (path === "/tier-list") {
    const { tiers, updatedAt } = await getTierList();
    return markdownResponse(buildTierListMarkdown(tiers, updatedAt));
  }

  const patchIdMatch = path.match(/^\/patch\/([^/]+)\/?$/);
  if (patchIdMatch) {
    const id = decodeURIComponent(patchIdMatch[1] as string);
    const patch = await getPatch(id).catch(() => null);
    if (!patch) {
      return markdownResponse(buildMarkdown404(path), 404);
    }
    return markdownResponse(buildPatchDetailMarkdown(patch as any));
  }

  const heroSlugMatch = path.match(/^\/hero\/([^/]+)\/?$/);
  if (heroSlugMatch) {
    const slug = decodeURIComponent(heroSlugMatch[1] as string);
    const profile = getHeroProfile(slug);
    if (!profile) {
      return markdownResponse(buildMarkdown404(path), 404);
    }
    const [patches, tierData] = await Promise.all([
      getAllTranslatedPatches().catch(() => []),
      getTierList().catch(() => null),
    ]);
    const { balanceEntries } = buildHeroPatchHistory(slug, patches);
    let tierMatch: { tier: Tier; hero: TierHero } | null = null;
    if (tierData) {
      for (const tier of tierData.tiers) {
        const found = tier.heroes.find((h) => h.slug === slug);
        if (found) {
          tierMatch = { tier, hero: found };
          break;
        }
      }
    }
    return markdownResponse(
      buildHeroHistoryMarkdown(
        profile,
        tierMatch,
        tierData?.updatedAt ?? null,
        balanceEntries
      )
    );
  }

  return markdownResponse(buildMarkdown404(path), 404);
}
