import { NextResponse } from "next/server";
import { getRecentPatchesWithContent } from "@/lib/patches";
import { getTierList } from "@/lib/tier-list-source";
import { buildLlmsFullTxt } from "@/lib/markdown";

export const revalidate = 1800;

export async function GET() {
  const [patches, tierData] = await Promise.all([
    getRecentPatchesWithContent(10).catch(() => []),
    getTierList(),
  ]);

  const body = buildLlmsFullTxt(patches as any, tierData.tiers, tierData.updatedAt);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600",
    },
  });
}
