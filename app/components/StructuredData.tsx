import {
  buildCanonicalUrl,
  DEFAULT_OG_IMAGE,
  SITE_BRAND_NAME,
  SITE_NAME,
  SITE_URL,
  stripHtml,
} from "@/lib/site";
import { replaceEnglishTitles } from "@/app/utils/textReplacer";
import { ROLE_LABELS, TIER_SOURCE_URL, type Tier } from "@/lib/tier-list";

const PUBLISHER_ORG = {
  "@type": "Organization",
  name: SITE_BRAND_NAME,
  alternateName: SITE_NAME,
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: buildCanonicalUrl("/icons/icon-512.png"),
  },
};

function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function WebSiteStructuredData() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "패치로그 Patchlog - 마블 라이벌즈 한글 패치노트",
    alternateName: ["Patchlog", "패치로그"],
    url: SITE_URL,
    inLanguage: "ko-KR",
    description:
      "마블 라이벌즈 최신 패치노트와 영웅 밸런스 변경, 티어 리스트를 한국어로 정리해 제공하는 Patchlog",
    publisher: PUBLISHER_ORG,
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
    />
  );
}

export function ArticleStructuredData({
  title,
  content,
  publishedAt,
  updatedAt,
  url,
  image,
  sourceUrl,
  mentionedHeroes = [],
}: {
  title: string;
  content: string;
  publishedAt: string;
  updatedAt?: string | null;
  url: string;
  image?: string | null;
  sourceUrl?: string | null;
  mentionedHeroes?: Array<{ en: string; ko: string }>;
}) {
  const dynamicKeywords = [
    "마블 라이벌즈",
    "Marvel Rivals",
    "패치노트",
    "히어로 밸런스",
    ...mentionedHeroes.slice(0, 12).map((h) => h.ko),
  ];

  const structuredData: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: replaceEnglishTitles(stripHtml(content)).substring(0, 160),
    inLanguage: "ko-KR",
    image: image || buildCanonicalUrl(DEFAULT_OG_IMAGE),
    datePublished: publishedAt,
    dateModified: updatedAt || publishedAt,
    author: PUBLISHER_ORG,
    publisher: PUBLISHER_ORG,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    articleSection: "게임 패치노트",
    keywords: dynamicKeywords,
    about: {
      "@type": "VideoGame",
      name: "Marvel Rivals",
      alternateName: "마블 라이벌즈",
      genre: "팀 기반 히어로 슈터",
      publisher: {
        "@type": "Organization",
        name: "NetEase Games",
      },
    },
  };

  if (sourceUrl) {
    structuredData.isBasedOn = sourceUrl;
  }

  if (mentionedHeroes.length > 0) {
    structuredData.mentions = mentionedHeroes.slice(0, 20).map((hero) => ({
      "@type": "Thing",
      name: hero.ko,
      alternateName: hero.en,
    }));
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
    />
  );
}

export function PatchCollectionStructuredData({
  patches,
}: {
  patches: Array<{
    id: string;
    title: string;
    published_at: string;
    translated_ko?: string | null;
    content?: string | null;
  }>;
}) {
  const topPatches = patches.slice(0, 10);
  const itemListElements = topPatches.map((patch, index) => ({
    "@type": "ListItem",
    position: index + 1,
    url: buildCanonicalUrl(`/patch/${patch.id}`),
    name: replaceEnglishTitles(patch.title),
    description: replaceEnglishTitles(
      stripHtml(patch.translated_ko || patch.content)
    ).substring(0, 160),
    datePublished: patch.published_at,
  }));

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "마블 라이벌즈 패치노트 목록",
      inLanguage: "ko-KR",
      description:
        "Marvel Rivals 최신 패치노트와 밸런스 변경 히스토리를 한국어로 정리한 목록 페이지",
      url: buildCanonicalUrl("/patch"),
      isPartOf: {
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
      },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: itemListElements,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "홈",
          item: buildCanonicalUrl("/"),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "패치노트",
          item: buildCanonicalUrl("/patch"),
        },
      ],
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
    />
  );
}

export function TierListStructuredData({
  tiers,
  updatedAt,
}: {
  tiers: Tier[];
  updatedAt: string;
}) {
  const pageUrl = buildCanonicalUrl("/tier-list");
  let rank = 0;
  const itemListElement = tiers.flatMap((tier) =>
    tier.heroes.map((hero) => {
      rank += 1;
      const roleLabel = hero.role ? ROLE_LABELS[hero.role] : "";
      return {
        "@type": "ListItem",
        position: rank,
        name: `${hero.koName} (${hero.name})`,
        description: `${tier.id} 티어 (${tier.label})${roleLabel ? ` · ${roleLabel}` : ""} · 승률 ${hero.winRate.toFixed(1)}% · 픽률 ${hero.pickRate.toFixed(1)}%`,
      };
    })
  );

  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "마블 라이벌즈 영웅 티어 리스트",
      inLanguage: "ko-KR",
      url: pageUrl,
      numberOfItems: itemListElement.length,
      itemListOrder: "https://schema.org/ItemListOrderAscending",
      itemListElement,
    },
    {
      "@context": "https://schema.org",
      "@type": "Dataset",
      name: "마블 라이벌즈 영웅 승률·픽률 티어 데이터",
      description:
        "마블 라이벌즈 전 영웅의 랭크 매치 승률, 픽률 및 S~F 티어 분류 데이터",
      url: pageUrl,
      inLanguage: "ko-KR",
      dateModified: updatedAt,
      isBasedOn: TIER_SOURCE_URL,
      creator: PUBLISHER_ORG,
      keywords: [
        "마블 라이벌즈 티어 리스트",
        "Marvel Rivals Tier List",
        "영웅 승률",
        "영웅 픽률",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "홈",
          item: buildCanonicalUrl("/"),
        },
        {
          "@type": "ListItem",
          position: 2,
          name: "티어 리스트",
          item: pageUrl,
        },
      ],
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
    />
  );
}

export function BreadcrumbStructuredData({
  items,
}: {
  items: Array<{
    name: string;
    url: string;
  }>;
}) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
    />
  );
}

export function GameStructuredData() {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: "Marvel Rivals",
    alternateName: "마블 라이벌즈",
    description: "마블 히어로들이 등장하는 팀 기반 슈퍼히어로 슈터 게임",
    genre: ["액션", "슈터", "멀티플레이어"],
    gamePlatform: ["PC", "Steam"],
    publisher: {
      "@type": "Organization",
      name: "NetEase Games",
    },
    operatingSystem: "Windows",
    applicationCategory: "Game",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "KRW",
      availability: "https://schema.org/InStock",
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
    />
  );
}
