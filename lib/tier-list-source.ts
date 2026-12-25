import "server-only";

import { unstable_cache } from "next/cache";
import {
  EXTRA_HERO_META,
  TIERS,
  TIER_UPDATED_AT,
  type HeroRole,
  type Tier,
  type TierHero,
} from "./tier-list";

const SOURCE_URL = "https://metabot.gg/ko_KR/marvelrivals/heroes/tier-list";

type TierId = Tier["id"];

const TIER_ORDER: readonly TierId[] = ["S", "A", "B", "C", "D", "F"];
const COLOR_TO_TIER: Record<string, TierId> = {
  FF4655: "S",
  FF9F43: "A",
  F5D142: "B",
  "4ADE80": "C",
  "5DA9F5": "D",
  "9CA3AF": "F",
};

const MIN_HEROES = 25;
const MIN_POPULATED_TIERS = 4;
const FAILURE_COOLDOWN_MS = 5 * 60 * 1000;

const HERO_META = new Map<string, { koName: string; role: HeroRole | null }>();
for (const tier of TIERS) {
  for (const hero of tier.heroes) {
    HERO_META.set(hero.slug, { koName: hero.koName, role: hero.role });
  }
}
for (const [slug, meta] of Object.entries(EXTRA_HERO_META)) {
  HERO_META.set(slug, meta);
}

type ParsedRow = {
  tier: TierId;
  slug: string;
  name: string;
  winRate: number;
  pickRate: number;
  iconUrl?: string;
};

type ParsedSource = {
  rows: ParsedRow[];
  updatedAt?: string;
};

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#(?:39|x27);/gi, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

function formatKstDate(dateInput?: string | Date): string {
  const date = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(date.getTime())) {
    return formatKstDate(new Date());
  }
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Seoul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function parseJsonLd(html: string): ParsedSource | null {
  const scriptRegex =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;

  const rows: ParsedRow[] = [];
  let updatedAt: string | undefined;

  let match: RegExpExecArray | null;
  while ((match = scriptRegex.exec(html)) !== null) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(match[1]);
    } catch {
      continue;
    }

    const rawGraph =
      parsed && typeof parsed === "object" && "@graph" in parsed && Array.isArray((parsed as { "@graph"?: unknown[] })["@graph"])
        ? (parsed as { "@graph": unknown[] })["@graph"]
        : [parsed];

    for (const node of rawGraph) {
      if (!node || typeof node !== "object") continue;
      const record = node as Record<string, unknown>;

      if (!updatedAt && typeof record.dateModified === "string") {
        updatedAt = formatKstDate(record.dateModified);
      }

      if (record["@type"] !== "ItemList") continue;
      const id = typeof record["@id"] === "string" ? record["@id"] : "";
      const tierMatch = id.match(/#([sabdcf])-tier$/i);
      if (!tierMatch) continue;
      const tier = tierMatch[1].toUpperCase() as TierId;

      const elements = Array.isArray(record.itemListElement) ? record.itemListElement : [];
      for (const entry of elements) {
        if (!entry || typeof entry !== "object") continue;
        const item = (entry as { item?: Record<string, unknown> }).item;
        if (!item || typeof item !== "object") continue;

        const itemRef =
          (typeof item["@id"] === "string" ? item["@id"] : "") ||
          (typeof item.url === "string" ? item.url : "");
        const slug = itemRef.match(/\/hero\/([a-z0-9-]+)(?:\/|$)/i)?.[1]?.toLowerCase();
        const name = typeof item.name === "string" ? item.name.trim() : "";
        const description = typeof item.description === "string" ? item.description : "";
        const win =
          description.match(/승률\s*([0-9.]+)%/)?.[1] ??
          description.match(/win\s*rate[:\s]*([0-9.]+)%/i)?.[1];
        const pick =
          description.match(/픽률\s*([0-9.]+)%/)?.[1] ??
          description.match(/pick\s*rate[:\s]*([0-9.]+)%/i)?.[1];
        const image = typeof item.image === "string" && item.image.startsWith("https://")
          ? item.image
          : undefined;

        if (!slug || !name || !win) continue;

        rows.push({
          tier,
          slug,
          name,
          winRate: Number(win),
          pickRate: pick ? Number(pick) : 0,
          iconUrl: image,
        });
      }
    }
  }

  if (rows.length === 0) return null;
  return { rows, updatedAt };
}

function parseHtmlCards(html: string): ParsedSource {
  // MetaBot의 D/F 티어 카드는 class=xIJRYW_itemCard처럼 따옴표 없이 직렬화된다.
  const segments = html
    .split(/(?=<a\b[^>]*\bclass=(?:"[^"]*itemCard[^"]*"|'[^']*itemCard[^']*'|[^\s>]*itemCard[^\s>]*))/)
    .slice(1);

  const rows: ParsedRow[] = [];

  for (const segment of segments) {
    const card = segment.split("</a>")[0] ?? segment;
    const color = card.match(/--tier-color:\s*#([0-9A-Fa-f]{6})/)?.[1]?.toUpperCase();
    const tier = color ? COLOR_TO_TIER[color] : undefined;
    const slug = (
      card.match(/href=["'][^"']*\/hero\/([a-z0-9-]+)(?:\/|["'])/i)?.[1] ??
      card.match(/hero-icons(?:%2F|\/)([a-z0-9-]+)\.(?:png|webp)/i)?.[1]
    )?.toLowerCase();
    const win = card.match(/title=["'][^"']*승률:\s*([0-9.]+)%/)?.[1];
    const pick = card.match(/title=["'][^"']*픽률:\s*([0-9.]+)%/)?.[1];
    const rawName = card.match(/title=["']([^"']*?)\s+승률:/)?.[1];

    if (!tier || !slug || !win || !rawName) continue;

    rows.push({
      tier,
      slug,
      name: decodeHtmlEntities(rawName),
      winRate: Number(win),
      pickRate: pick ? Number(pick) : 0,
      iconUrl: `https://metabotgg.s3.us-west-2.amazonaws.com/web/marvel-rivals/hero-icons/${slug}.png`,
    });
  }

  return { rows };
}

function buildTiers(rows: ParsedRow[]): Tier[] | null {
  const seen = new Set<string>();
  const uniqueRows: ParsedRow[] = [];

  for (const row of rows) {
    if (seen.has(row.slug)) continue;
    seen.add(row.slug);
    uniqueRows.push(row);
  }

  if (uniqueRows.length < MIN_HEROES) return null;

  if (
    uniqueRows.some(
      (row) =>
        !Number.isFinite(row.winRate) ||
        row.winRate < 20 ||
        row.winRate > 85 ||
        !Number.isFinite(row.pickRate) ||
        row.pickRate < 0
    )
  ) {
    return null;
  }

  const tiers: Tier[] = [];
  for (const id of TIER_ORDER) {
    const template = TIERS.find((tier) => tier.id === id);
    if (!template) return null;

    const heroes: TierHero[] = uniqueRows
      .filter((row) => row.tier === id)
      .map((row) => {
        const meta = HERO_META.get(row.slug);
        return {
          slug: row.slug,
          name: row.name,
          koName: meta?.koName ?? row.name,
          role: meta?.role ?? null,
          winRate: row.winRate,
          pickRate: row.pickRate,
          ...(row.iconUrl ? { iconUrl: row.iconUrl } : {}),
        };
      });

    if (heroes.length > 0) {
      tiers.push({ ...template, heroes });
    }
  }

  if (tiers.length < MIN_POPULATED_TIERS) return null;
  return tiers;
}

type TierListResult = { tiers: Tier[]; updatedAt: string; live: boolean };

async function fetchLiveTierList(): Promise<TierListResult> {
  const response = await fetch(SOURCE_URL, {
    headers: {
      "user-agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "accept-language": "ko-KR,ko;q=0.9",
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!response.ok) {
    throw new Error(`tier list fetch failed: ${response.status}`);
  }

  const html = await response.text();

  // 1차: JSON-LD 구조화 데이터(마크업·따옴표 변경에 안전), 2차: HTML 카드 파싱
  const jsonLd = parseJsonLd(html);
  const jsonLdTiers = jsonLd ? buildTiers(jsonLd.rows) : null;
  if (jsonLdTiers) {
    return {
      tiers: jsonLdTiers,
      updatedAt: jsonLd?.updatedAt ?? formatKstDate(),
      live: true,
    };
  }

  const htmlCards = parseHtmlCards(html);
  const htmlTiers = buildTiers(htmlCards.rows);
  if (htmlTiers) {
    return {
      tiers: htmlTiers,
      updatedAt: jsonLd?.updatedAt ?? formatKstDate(),
      live: true,
    };
  }

  throw new Error("tier list parse rejected by validation");
}

const getCachedLiveTierList = unstable_cache(
  fetchLiveTierList,
  ["marvel-tier-list-v2"],
  {
    revalidate: 43200,
    tags: ["tier-list"],
  }
);

let lastFailureAt = 0;

export async function getTierList(): Promise<TierListResult> {
  if (lastFailureAt > 0 && Date.now() - lastFailureAt < FAILURE_COOLDOWN_MS) {
    return { tiers: TIERS, updatedAt: TIER_UPDATED_AT, live: false };
  }

  try {
    const result = await getCachedLiveTierList();
    lastFailureAt = 0;
    return result;
  } catch (error) {
    lastFailureAt = Date.now();
    console.error("[tier-list] falling back to snapshot:", error);
    return { tiers: TIERS, updatedAt: TIER_UPDATED_AT, live: false };
  }
}
