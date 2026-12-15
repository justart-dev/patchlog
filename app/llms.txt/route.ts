import { NextResponse } from "next/server";
import { getPatches } from "@/lib/patches";
import { getTierList } from "@/lib/tier-list-source";
import { buildLlmsTxt } from "@/lib/markdown";

export const revalidate = 600;

export async function GET() {
  const [patches, tierData] = await Promise.all([
    getPatches(15).catch(() => []),
    getTierList(),
  ]);

  const body = buildLlmsTxt(patches as any, tierData.tiers, tierData.updatedAt);

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=600, stale-while-revalidate=3600",
    },
  });
}
