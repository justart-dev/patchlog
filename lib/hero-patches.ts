import { EXTRA_HERO_META, HERO_ICONS, TIERS, type HeroRole } from "./tier-list";

export interface HeroProfile {
  slug: string;
  name: string;
  koName: string;
  role: HeroRole | null;
  iconUrl?: string;
  aliases: string[];
}

export interface PatchHeroSection {
  anchorId: string;
  slug: string;
  koName: string;
  label: string;
  iconUrl?: string;
  sectionHtml: string;
  headingIndex: number;
}

export interface HeroPatchHistoryEntry {
  patchId: string;
  patchTitle: string;
  publishedAt: string;
  anchorId: string;
  label: string;
  sectionHtml: string;
}

export interface HeroMentionEntry {
  patchId: string;
  patchTitle: string;
  publishedAt: string;
}

// 실제 DB 번역본에서 등장하는 모든 표기 변형(띄어쓰기·약칭·외래어 변형 포함)
const EXTRA_ALIASES: Record<string, string[]> = {
  "black-panther": ["블랙팬서", "블랙 팬서", "black panther"],
  "black-widow": ["블랙위도우", "블랙 위도우", "black widow"],
  "cloak-dagger": ["클록 & 대거", "클록 앤 대거", "클록&대거", "cloak & dagger", "cloak and dagger"],
  daredevil: ["데어데블", "데어데빌", "daredevil"],
  deadpool: ["데드풀", "deadpool"],
  "doctor-strange": ["닥터 스트레인지", "닥터스트레인지", "doctor strange"],
  dracula: ["드라큘라", "dracula"],
  "gorr-the-god-butcher": ["고르", "신 도살자 고르", "gorr", "gorr the god butcher"],
  "iron-man": ["아이언맨", "아이언 맨", "iron man"],
  "jeff-the-land-shark": ["제프 더 랜드 샤크", "땅상어 제프", "제프", "jeff the land shark", "jeff"],
  jubilee: ["주빌리", "쥬빌리", "jubilee"],
  nightcrawler: ["나이트크롤러", "나이트 크롤러", "nightcrawler"],
  psylocke: ["사일록", "사이록", "psylocke"],
  "spider-man": ["스파이더맨", "스파이더 맨", "spider-man", "spiderman"],
  "star-lord": ["스타로드", "스타 로드", "star-lord", "star lord"],
  "the-hood": ["더 후드", "후드", "the hood", "hood"],
  "the-punisher": ["퍼니셔", "더 퍼니셔", "punisher", "the punisher"],
  "the-thing": ["더 씽", "씽", "싱", "the thing", "thing"],
};

function normalizeLookupKey(raw: string): string {
  return raw
    .replace(/&amp;/gi, "&")
    .replace(/&nbsp;/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s*[-–—:]\s*(vanguard|duelist|strategist|뱅가드|듀얼리스트|전략가|스트래티지스트).*$/i, "")
    .replace(/[:：]\s*$/g, "")
    .replace(/[\s·\-_'"’]+/g, "")
    .toLowerCase()
    .trim();
}

function buildHeroCatalog(): {
  heroes: HeroProfile[];
  bySlug: Map<string, HeroProfile>;
  byAlias: Map<string, HeroProfile>;
} {
  const bySlug = new Map<string, HeroProfile>();

  for (const tier of TIERS) {
    for (const hero of tier.heroes) {
      const aliases = new Set<string>([
        hero.koName,
        hero.name,
        hero.slug.replace(/-/g, " "),
        ...(EXTRA_ALIASES[hero.slug] || []),
      ]);
      bySlug.set(hero.slug, {
        slug: hero.slug,
        name: hero.name,
        koName: hero.koName,
        role: hero.role,
        iconUrl: HERO_ICONS[hero.slug] ?? hero.iconUrl,
        aliases: Array.from(aliases),
      });
    }
  }

  for (const [slug, meta] of Object.entries(EXTRA_HERO_META)) {
    if (bySlug.has(slug)) continue;
    const displayEn = slug
      .split("-")
      .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
      .join(" ");
    const aliases = new Set<string>([
      meta.koName,
      displayEn,
      ...(EXTRA_ALIASES[slug] || []),
    ]);
    bySlug.set(slug, {
      slug,
      name: displayEn,
      koName: meta.koName,
      role: meta.role,
      iconUrl: HERO_ICONS[slug],
      aliases: Array.from(aliases),
    });
  }

  const byAlias = new Map<string, HeroProfile>();
  const heroes = Array.from(bySlug.values());
  for (const hero of heroes) {
    for (const alias of hero.aliases) {
      const key = normalizeLookupKey(alias);
      if (key && !byAlias.has(key)) {
        byAlias.set(key, hero);
      }
    }
  }

  return { heroes, bySlug, byAlias };
}

const CATALOG = buildHeroCatalog();

export const ALL_HEROES: HeroProfile[] = CATALOG.heroes;

export function getHeroProfile(slug: string): HeroProfile | null {
  return CATALOG.bySlug.get(slug) ?? null;
}

export function matchHeroHeading(rawHeadingText: string): HeroProfile | null {
  const cleaned = rawHeadingText
    .replace(/&amp;/gi, "&")
    .replace(/<[^>]+>/g, "")
    .trim();
  if (!cleaned || cleaned.length > 36) return null;

  const key = normalizeLookupKey(cleaned);
  if (!key) return null;
  return CATALOG.byAlias.get(key) ?? null;
}

/**
 * 번역된 패치 HTML에서 영웅별 <h3> 섹션(캡틴 아메리카, 아이언맨 등)을 추출한다.
 * 밸런스 패치처럼 영웅별 <h3> 헤딩이 있는 글에서 정확한 섹션 본문과 앵커 ID를 생성한다.
 */
export function extractPatchHeroSections(html: string): PatchHeroSection[] {
  if (!html) return [];

  const headingRegex = /<h([23])[^>]*>([\s\S]*?)<\/h\1>/gi;
  const headings: Array<{
    level: number;
    text: string;
    start: number;
    end: number;
    h3Index: number;
  }> = [];

  let match: RegExpExecArray | null;
  let h3Counter = 0;
  while ((match = headingRegex.exec(html)) !== null) {
    const level = Number(match[1]);
    const text = match[2]
      .replace(/<[^>]+>/g, "")
      .replace(/&amp;/gi, "&")
      .replace(/&nbsp;/gi, " ")
      .trim();
    headings.push({
      level,
      text,
      start: match.index,
      end: match.index + match[0].length,
      h3Index: level === 3 ? h3Counter : -1,
    });
    if (level === 3) h3Counter += 1;
  }

  const slugCounts = new Map<string, number>();
  const sections: PatchHeroSection[] = [];

  for (let i = 0; i < headings.length; i += 1) {
    const h = headings[i];
    if (h.level !== 3) continue;

    const hero = matchHeroHeading(h.text);
    if (!hero) continue;

    const nextHeading = headings[i + 1];
    const bodyEnd = nextHeading ? nextHeading.start : html.length;
    const sectionHtml = html.slice(h.end, bodyEnd).trim();
    if (!sectionHtml) continue;

    const prevCount = slugCounts.get(hero.slug) ?? 0;
    slugCounts.set(hero.slug, prevCount + 1);
    const anchorId =
      prevCount === 0 ? `hero-${hero.slug}` : `hero-${hero.slug}-${prevCount + 1}`;

    sections.push({
      anchorId,
      slug: hero.slug,
      koName: hero.koName,
      label: h.text,
      iconUrl: hero.iconUrl,
      sectionHtml,
      headingIndex: h.h3Index,
    });
  }

  return sections;
}

/**
 * 추출된 영웅 섹션의 h3index에 맞춰 본문 <h3> 태그에 id="hero-..." 앵커와
 * /hero/[slug] 내부 링크(티어·이력)를 함께 주입한다.
 */
export function injectHeroSectionAnchors(
  html: string,
  sections: PatchHeroSection[]
): string {
  if (!html || sections.length === 0) return html;

  const sectionByH3Index = new Map<number, PatchHeroSection>();
  for (const section of sections) {
    sectionByH3Index.set(section.headingIndex, section);
  }

  let h3Idx = 0;
  return html.replace(/<h3(\s[^>]*)?>([\s\S]*?)<\/h3>/gi, (full, attrs = "", inner = "") => {
    const section = sectionByH3Index.get(h3Idx);
    h3Idx += 1;
    if (!section) return full;

    const cleanAttrs = String(attrs)
      .replace(/\sid=["'][^"']*["']/gi, "")
      .replace(/\sclass=["'][^"']*["']/gi, "");
    const safeHref = `/hero/${encodeURIComponent(section.slug)}`;
    return `<h3 id="${section.anchorId}" class="patch-hero-heading"${cleanAttrs}><span>${inner}</span><a href="${safeHref}" class="patch-hero-link">티어 · 이력 →</a></h3>`;
  });
}

/**
 * 특정 영웅의 역대 밸런스 패치 변경 히스토리 및 관련 패치 언급을 추출한다.
 */
export function buildHeroPatchHistory(
  slug: string,
  patches: Array<{
    id: string;
    title: string;
    published_at: string;
    translated_ko: string | null;
  }>
): {
  balanceEntries: HeroPatchHistoryEntry[];
  relatedMentions: HeroMentionEntry[];
} {
  const hero = getHeroProfile(slug);
  if (!hero) return { balanceEntries: [], relatedMentions: [] };

  const balanceEntries: HeroPatchHistoryEntry[] = [];
  const relatedMentions: HeroMentionEntry[] = [];
  const matchedPatchIds = new Set<string>();

  for (const patch of patches) {
    const body = patch.translated_ko || "";
    if (!body) continue;

    const sections = extractPatchHeroSections(body);
    const matching = sections.filter((s) => s.slug === slug);

    if (matching.length > 0) {
      matchedPatchIds.add(patch.id);
      for (const sec of matching) {
        balanceEntries.push({
          patchId: patch.id,
          patchTitle: patch.title,
          publishedAt: patch.published_at,
          anchorId: sec.anchorId,
          label: sec.label,
          sectionHtml: sec.sectionHtml,
        });
      }
      continue;
    }

    // 밸런스 섹션은 없지만 일반 패치/개발자 비전에서 해당 영웅이 언급된 경우
    const plain = `${patch.title} ${body.replace(/<[^>]+>/g, " ")}`.toLowerCase();
    const mentioned = hero.aliases.some((alias) => {
      const cleanAlias = alias.trim().toLowerCase();
      if (cleanAlias.length < 2) return false;
      return plain.includes(cleanAlias);
    });

    if (mentioned && !matchedPatchIds.has(patch.id)) {
      relatedMentions.push({
        patchId: patch.id,
        patchTitle: patch.title,
        publishedAt: patch.published_at,
      });
    }
  }

  return {
    balanceEntries,
    relatedMentions: relatedMentions.slice(0, 6),
  };
}
