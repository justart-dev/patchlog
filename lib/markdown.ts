import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import { SITE_URL, SITE_BRAND_NAME, buildCanonicalUrl } from "./site";
import { ROLE_LABELS, TIER_SOURCE_URL, type Tier, type TierHero } from "./tier-list";
import { ALL_HEROES, type HeroPatchHistoryEntry, type HeroProfile } from "./hero-patches";
import { replaceEnglishTitles } from "@/app/utils/textReplacer";

let turndown: TurndownService | null = null;

function getTurndown() {
  if (turndown) return turndown;
  const svc = new TurndownService({ headingStyle: "atx", codeBlockStyle: "fenced" });
  svc.use(gfm);
  svc.addRule("br", {
    filter: "br",
    replacement: () => "  \n",
  });
  svc.remove("script");
  svc.remove("style");
  turndown = svc;
  return svc;
}

export function htmlToMarkdown(html?: string | null) {
  if (!html) return "";
  const md = getTurndown().turndown(html).trim();
  return md;
}

export function buildMarkdown404(requestPath: string) {
  const canon = buildCanonicalUrl("/");
  const patchList = buildCanonicalUrl("/patch");
  const tierList = buildCanonicalUrl("/tier-list");
  const sitemap = buildCanonicalUrl("/sitemap.xml");
  return (
    `# 404 — 페이지를 찾을 수 없습니다 (Not Found)\n\n` +
    `요청한 경로 \`${requestPath}\`는 존재하지 않습니다.\n\n` +
    `## 다음 위치를 확인해 보세요 (Where to look next)\n\n` +
    `- [홈 / Home](${canon})\n` +
    `- [전체 패치노트 목록 / Patch list](${patchList})\n` +
    `- [영웅 티어 리스트 / Tier list](${tierList})\n` +
    `- [사이트맵 / Sitemap](${sitemap})\n`
  );
}

export type PatchSummary = {
  id: string;
  title: string;
  published_at: string;
};

export type PatchWithContent = PatchSummary & {
  url?: string | null;
  translated_ko?: string | null;
  content?: string | null;
};

export function buildSiteOverviewMarkdown(patches: PatchSummary[]) {
  const list = patches.length
    ? patches
        .map(
          (p) =>
            `- [${escapeMdLinkText(replaceEnglishTitles(p.title))}](${buildCanonicalUrl(`/patch/${p.id}`)}) — ${formatDate(p.published_at)}`
        )
        .join("\n")
    : "_아직 등록된 패치가 없습니다._";
  return (
    `# ${SITE_BRAND_NAME} (패치로그)\n\n` +
    `> 마블 라이벌즈(Marvel Rivals) 한글 패치노트 및 영웅 티어 리스트 사이트. Steam과 공식 홈페이지를 매일 3회(한국시간 06·18·20시) 확인해 새 패치를 수집·번역해 한국어로 제공합니다.\n\n` +
    `Patchlog translates Marvel Rivals patch notes into Korean using an in-game glossary (560+ mapped hero skills & keybinds) and publishes live tier rankings.\n\n` +
    `All core pages (\`/\`, \`/patch\`, \`/patch/:id\`, \`/tier-list\`) support Markdown via \`Accept: text/markdown\` content negotiation (\`Vary: Accept\`).\n\n` +
    `## 최신 패치노트 (Latest patches)\n\n` +
    `${list}\n\n` +
    `## 주요 경로 (Key URLs)\n\n` +
    `- [전체 패치노트 목록 / Patch list](${buildCanonicalUrl("/patch")})\n` +
    `- [영웅 티어 리스트 / Tier list](${buildCanonicalUrl("/tier-list")})\n` +
    `- [LLMs 인덱스 / llms.txt](${buildCanonicalUrl("/llms.txt")})\n` +
    `- [LLMs 전체 다이제스트 / llms-full.txt](${buildCanonicalUrl("/llms-full.txt")})\n` +
    `- [RSS 피드 / feed.xml](${buildCanonicalUrl("/feed.xml")})\n` +
    `- [사이트맵 / Sitemap](${buildCanonicalUrl("/sitemap.xml")})\n`
  );
}

export function buildPatchListMarkdown(patches: PatchSummary[]) {
  const header =
    `# 마블 라이벌즈 패치노트 목록 / Marvel Rivals Patch Notes\n\n` +
    `게시일 최신순으로 정렬된 한글 번역 패치노트 목록입니다. 각 링크에서 상세 변경사항을 확인할 수 있습니다.\n\n`;
  if (!patches.length) return header + "_아직 등록된 패치가 없습니다._\n";
  const items = patches
    .map(
      (p) =>
        `- [${escapeMdLinkText(replaceEnglishTitles(p.title))}](${buildCanonicalUrl(`/patch/${p.id}`)}) — ${formatDate(p.published_at)}`
    )
    .join("\n");
  return header + items + "\n";
}

export function buildPatchDetailMarkdown(p: PatchWithContent) {
  const canon = buildCanonicalUrl(`/patch/${p.id}`);
  const published = formatDate(p.published_at);
  const koTitle = replaceEnglishTitles(p.title);
  const sourceLine = p.url ? `원문 / Source: ${p.url}\n\n` : "";
  const canonLine = `HTML: ${canon}\n\n`;
  const bodyMd = htmlToMarkdown(p.translated_ko || p.content);
  return (
    `# ${escapeMdLinkText(koTitle)}\n\n` +
    `원제: ${p.title}\n` +
    `게시일: ${published} · ${SITE_BRAND_NAME} (패치로그)\n\n` +
    sourceLine +
    canonLine +
    (bodyMd ? bodyMd + "\n" : "_본문 없음_\n")
  );
}

export function buildTierListMarkdown(tiers: Tier[], updatedAt: string) {
  const totalHeroes = tiers.reduce((sum, t) => sum + t.heroes.length, 0);
  const sections = tiers
    .map((tier) => {
      const rows = tier.heroes
        .map((h) => {
          const role = h.role ? ROLE_LABELS[h.role] : "-";
          return `| ${h.koName} (${h.name}) | ${role} | ${h.winRate.toFixed(1)}% | ${h.pickRate.toFixed(1)}% |`;
        })
        .join("\n");
      return (
        `## ${tier.id} 티어 — ${tier.label} (${tier.heroes.length}명)\n\n` +
        `| 영웅 (Hero) | 역할 (Role) | 승률 (Win Rate) | 픽률 (Pick Rate) |\n` +
        `| --- | --- | ---: | ---: |\n` +
        `${rows}\n`
      );
    })
    .join("\n");

  return (
    `# 마블 라이벌즈 영웅 티어 리스트 (Marvel Rivals Tier List)\n\n` +
    `- 기준일 (Updated): ${updatedAt}\n` +
    `- 총 영웅 수 (Total Heroes): ${totalHeroes}명\n` +
    `- 출처 (Source): ${TIER_SOURCE_URL}\n` +
    `- HTML: ${buildCanonicalUrl("/tier-list")}\n\n` +
    `${sections}`
  );
}

export function buildLlmsTxt(
  patches: PatchSummary[],
  tiers: Tier[],
  tierUpdatedAt: string
) {
  const sTier = tiers.find((t) => t.id === "S")?.heroes || [];
  const sTierSummary = sTier.length
    ? sTier.map((h) => `${h.koName}(${h.name}, 승률 ${h.winRate.toFixed(1)}%)`).join(", ")
    : "집계 중";

  const patchLinks = patches
    .map(
      (p) =>
        `- [${escapeMdLinkText(replaceEnglishTitles(p.title))}](${buildCanonicalUrl(`/patch/${p.id}`)}): ${formatDate(p.published_at)}`
    )
    .join("\n");

  const heroLinks = ALL_HEROES.map((h) => {
    const role = h.role ? ROLE_LABELS[h.role] : "";
    return `- [${h.koName} (${h.name})](${buildCanonicalUrl(`/hero/${h.slug}`)})${role ? `: ${role} 패치 히스토리 · 티어` : ""}`;
  }).join("\n");

  return (
    `# ${SITE_BRAND_NAME} (패치로그)\n\n` +
    `> 마블 라이벌즈(Marvel Rivals) 공식 패치노트·밸런스 조정·개발자 비전을 한국어로 번역하고, 승률·픽률 기반 영웅 티어 리스트 및 영웅별 패치 히스토리를 제공하는 비공식 한국어 허브입니다.\n\n` +
    `- 공식 사이트: ${SITE_URL}\n` +
    `- 업데이트 주기: 매일 3회(한국시간 06·18·20시) Steam 및 공식 채널 자동 수집 후 한국어 번역 및 영문 잔류 재검증\n` +
    `- 마크다운 지원: \`/\`, \`/patch\`, \`/patch/:id\`, \`/tier-list\`, \`/hero/:slug\` 경로에 \`Accept: text/markdown\` 헤더로 요청하면 정제된 마크다운을 반환합니다.\n` +
    `- 현재 S티어 (${tierUpdatedAt} 기준): ${sTierSummary}\n\n` +
    `## 주요 페이지\n\n` +
    `- [홈](${buildCanonicalUrl("/")}): 패치로그 서비스 소개 및 자동 번역 파이프라인 안내\n` +
    `- [패치노트 아카이브](${buildCanonicalUrl("/patch")}): 최신 마블 라이벌즈 한국어 패치노트 및 밸런스 패치 목록\n` +
    `- [마블 라이벌즈 티어 리스트](${buildCanonicalUrl("/tier-list")}): 전 영웅 S~F 티어, 역할군(뱅가드·듀얼리스트·스트래티지스트), 승률·픽률 순위\n` +
    `- [전체 텍스트 다이제스트](${buildCanonicalUrl("/llms-full.txt")}): 티어 리스트 전체 표와 최신 패치노트 전문을 한 파일로 제공\n` +
    `- [RSS 피드](${buildCanonicalUrl("/feed.xml")}): 최신 패치노트 RSS 2.0 피드\n` +
    `- [사이트맵](${buildCanonicalUrl("/sitemap.xml")}): 전체 인덱스 URL 목록\n\n` +
    `## 최신 패치노트\n\n` +
    `${patchLinks || "_등록된 패치노트가 없습니다._"}\n\n` +
    `## 영웅별 패치 히스토리 (${ALL_HEROES.length}명)\n\n` +
    `${heroLinks}\n`
  );
}

export function buildHeroHistoryMarkdown(
  hero: HeroProfile,
  tierMatch: { tier: Tier; hero: TierHero } | null,
  tierUpdatedAt: string | null,
  balanceEntries: HeroPatchHistoryEntry[]
) {
  const role = hero.role ? ROLE_LABELS[hero.role] : "-";
  const statLines = tierMatch
    ? `- 현재 티어 (${tierUpdatedAt || ""}): ${tierMatch.tier.id} 티어 (${tierMatch.tier.label})\n` +
      `- 승률: ${tierMatch.hero.winRate.toFixed(1)}% · 픽률: ${tierMatch.hero.pickRate.toFixed(1)}%\n`
    : "";

  const entriesMd = balanceEntries.length
    ? balanceEntries
        .map((entry) => {
          const patchUrl = buildCanonicalUrl(`/patch/${entry.patchId}#${entry.anchorId}`);
          const bodyMd = htmlToMarkdown(entry.sectionHtml);
          return (
            `### ${formatDate(entry.publishedAt)} — ${escapeMdLinkText(replaceEnglishTitles(entry.patchTitle))}\n\n` +
            `원문 패치: ${patchUrl}\n\n` +
            `${bodyMd}\n`
          );
        })
        .join("\n")
    : "_아직 등록된 밸런스 조정 이력이 없습니다._\n";

  return (
    `# 마블 라이벌즈 ${hero.koName} (${hero.name}) 패치 히스토리 · 티어\n\n` +
    `- 역할군: ${role}\n` +
    statLines +
    `- HTML: ${buildCanonicalUrl(`/hero/${hero.slug}`)}\n\n` +
    `## 역대 밸런스 변경 히스토리 (${balanceEntries.length}건)\n\n` +
    entriesMd
  );
}

export function buildLlmsFullTxt(
  patches: PatchWithContent[],
  tiers: Tier[],
  tierUpdatedAt: string
) {
  const tierMd = buildTierListMarkdown(tiers, tierUpdatedAt);
  const patchSections = patches
    .map((p) => buildPatchDetailMarkdown(p))
    .join("\n---\n\n");

  return (
    `# ${SITE_BRAND_NAME} (패치로그) — Full Digest\n\n` +
    `> 마블 라이벌즈(Marvel Rivals) 최신 한국어 패치노트 전문과 전 영웅 티어 리스트 통합 문서입니다.\n` +
    `> 사이트: ${SITE_URL}\n\n` +
    `---\n\n` +
    `${tierMd}\n` +
    `---\n\n` +
    `# 최신 패치노트 전문 (Latest Patch Notes)\n\n` +
    `${patchSections || "_등록된 패치노트가 없습니다._\n"}`
  );
}

function escapeMdLinkText(s: string) {
  return s.replace(/\[/g, "\\[").replace(/\]/g, "\\]");
}

function formatDate(iso: string) {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toISOString().slice(0, 10);
  } catch {
    return iso;
  }
}
