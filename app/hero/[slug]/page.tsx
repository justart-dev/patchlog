import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllTranslatedPatches } from "@/lib/patches";
import { getTierList } from "@/lib/tier-list-source";
import { ROLE_LABELS, type Tier, type TierHero } from "@/lib/tier-list";
import {
  ALL_HEROES,
  buildHeroPatchHistory,
  getHeroProfile,
} from "@/lib/hero-patches";
import { buildCanonicalUrl, DEFAULT_OG_IMAGE_SIZE } from "@/lib/site";
import { BreadcrumbStructuredData } from "@/app/components/StructuredData";
import { addStylesToHtml, sanitizeHtml } from "@/app/utils/htmlUtils";
import { replaceEnglishTitles, wrapSkillsWithUnderline } from "@/app/utils/textReplacer";
import { getSkillMap } from "@/app/utils/skillMapService";
import { formatDateKST } from "@/app/utils/dateFormatter";

export const revalidate = 3600;

interface HeroPageProps {
  params: Promise<{ slug: string }>;
}

function getWinRateColor(winRate: number): string {
  if (winRate >= 54) return "var(--semantic-buff)";
  if (winRate < 49) return "var(--semantic-nerf)";
  return "var(--text-primary)";
}

function getWinRateBarWidth(winRate: number): number {
  const normalized = ((winRate - 40) / 22) * 100;
  return Math.max(8, Math.min(100, normalized));
}

function findHeroInTiers(
  slug: string,
  tiers: Tier[]
): { tier: Tier; hero: TierHero } | null {
  for (const tier of tiers) {
    const found = tier.heroes.find((h) => h.slug === slug);
    if (found) return { tier, hero: found };
  }
  return null;
}

export async function generateStaticParams() {
  return ALL_HEROES.map((hero) => ({ slug: hero.slug }));
}

export async function generateMetadata({ params }: HeroPageProps): Promise<Metadata> {
  const { slug } = await params;
  const profile = getHeroProfile(slug);
  if (!profile) return {};

  const tierData = await getTierList().catch(() => null);
  const tierMatch = tierData ? findHeroInTiers(slug, tierData.tiers) : null;
  const roleLabel = profile.role ? ROLE_LABELS[profile.role] : "";
  const statSnippet = tierMatch
    ? `현재 ${tierMatch.tier.id} 티어(승률 ${tierMatch.hero.winRate.toFixed(1)}%, 픽률 ${tierMatch.hero.pickRate.toFixed(1)}%). `
    : "";

  const title = `마블 라이벌즈 ${profile.koName} 패치 히스토리 · 티어`;
  const description = `${statSnippet}마블 라이벌즈 ${profile.koName}(${profile.name})의 역대 밸런스 버프·너프 패치 변경 내역을 한국어 스킬 단축키와 함께 정리했습니다.`;
  const canonicalUrl = buildCanonicalUrl(`/hero/${slug}`);
  const ogParams = new URLSearchParams({
    type: "hero",
    slug,
  });
  if (tierMatch) {
    ogParams.set("tier", tierMatch.tier.id);
    ogParams.set("win", tierMatch.hero.winRate.toFixed(1));
    ogParams.set("pick", tierMatch.hero.pickRate.toFixed(1));
  }
  const ogImageUrl = buildCanonicalUrl(`/api/og?${ogParams.toString()}`);

  return {
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    },
    alternates: {
      canonical: canonicalUrl,
    },
    title,
    description,
    keywords: [
      `마블 라이벌즈 ${profile.koName}`,
      `마블 라이벌즈 ${profile.koName} 패치`,
      `마블 라이벌즈 ${profile.koName} 너프`,
      `마블 라이벌즈 ${profile.koName} 버프`,
      `마블 라이벌즈 ${profile.koName} 티어`,
      `${profile.name} Marvel Rivals patch`,
      ...(roleLabel ? [`마블 라이벌즈 ${roleLabel}`] : []),
    ],
    openGraph: {
      title: `${title} | 패치로그`,
      description,
      url: canonicalUrl,
      type: "article",
      images: [
        {
          url: ogImageUrl,
          ...DEFAULT_OG_IMAGE_SIZE,
          alt: `${profile.koName} 패치 히스토리 - 패치로그`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | 패치로그`,
      description,
      images: [ogImageUrl],
    },
  };
}

export default async function HeroHistoryPage({ params }: HeroPageProps) {
  const { slug } = await params;
  const profile = getHeroProfile(slug);

  if (!profile) {
    notFound();
  }

  const [patches, tierData, skillMap] = await Promise.all([
    getAllTranslatedPatches().catch(() => []),
    getTierList().catch(() => null),
    getSkillMap().catch(() => ({} as Record<string, string>)),
  ]);

  const { balanceEntries, relatedMentions } = buildHeroPatchHistory(slug, patches);
  const tierMatch = tierData ? findHeroInTiers(slug, tierData.tiers) : null;
  const roleLabel = profile.role ? ROLE_LABELS[profile.role] : null;
  const sameRoleHeroes = ALL_HEROES.filter(
    (h) => h.slug !== profile.slug && h.role === profile.role
  );

  const styledEntries = balanceEntries.map((entry) => ({
    ...entry,
    renderedHtml: sanitizeHtml(
      wrapSkillsWithUnderline(addStylesToHtml(entry.sectionHtml), skillMap)
    ),
  }));

  const winRateColor = tierMatch ? getWinRateColor(tierMatch.hero.winRate) : "var(--text-primary)";
  const winBarWidth = tierMatch ? getWinRateBarWidth(tierMatch.hero.winRate) : 0;

  return (
    <>
      <BreadcrumbStructuredData
        items={[
          { name: "홈", url: buildCanonicalUrl("/") },
          { name: "티어표", url: buildCanonicalUrl("/tier-list") },
          { name: profile.koName, url: buildCanonicalUrl(`/hero/${profile.slug}`) },
        ]}
      />

      <div className="pt-24 pb-20">
        <div className="mx-auto w-full max-w-[880px] px-6 sm:px-10">
          {/* Breadcrumb */}
          <div className="mb-6 flex flex-wrap items-center gap-2 type-sm font-semibold text-[var(--text-muted)]">
            <Link
              href="/tier-list"
              className="group inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors duration-150"
            >
              <svg
                className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-0.5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2.2}
                  d="M15 19l-7-7 7-7"
                />
              </svg>
              <span>티어표</span>
            </Link>
            <span aria-hidden="true">·</span>
            <Link
              href="/patch"
              prefetch={false}
              className="hover:text-[var(--text-primary)] transition-colors duration-150"
            >
              패치 아카이브
            </Link>
          </div>

          {/* Hero Masthead */}
          <header className="pb-8 border-b border-[var(--border-hairline)]">
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                {profile.iconUrl ? (
                  <img
                    src={profile.iconUrl}
                    alt={profile.koName}
                    width={76}
                    height={76}
                    referrerPolicy="no-referrer"
                    className="h-[68px] w-[68px] sm:h-[76px] sm:w-[76px] shrink-0 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] object-cover"
                  />
                ) : (
                  <div className="flex h-[68px] w-[68px] sm:h-[76px] sm:w-[76px] shrink-0 items-center justify-center rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-2xl font-black text-[var(--text-muted)]">
                    {profile.name.slice(0, 1)}
                  </div>
                )}

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h1 className="text-3xl sm:text-4xl font-black tracking-[-0.03em] leading-none text-[var(--text-primary)]">
                      {profile.koName}
                    </h1>
                    {roleLabel ? (
                      <span className="inline-flex items-center rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                        {roleLabel}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1.5 text-sm font-medium text-[var(--text-muted)]">
                    {profile.name}
                  </p>
                </div>
              </div>

              {tierMatch && tierData?.updatedAt ? (
                <p className="text-xs font-semibold tabular-nums text-[var(--text-muted)] shrink-0">
                  티어 기준일{" "}
                  <span className="text-[var(--text-secondary)]">
                    {tierData.updatedAt.replace(/-/g, ".")}
                  </span>
                </p>
              ) : null}
            </div>

            {/* Live Tier & Stat Strip */}
            {tierMatch ? (
              <div className="mt-6 grid grid-cols-3 gap-px bg-[var(--border-hairline)] p-px rounded-sm">
                <div className="bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">현재 티어</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span
                      className="text-2xl font-black leading-none tracking-tighter tabular-nums"
                      style={{ color: tierMatch.tier.color }}
                    >
                      {tierMatch.tier.id}
                    </span>
                    <span className="hidden sm:inline text-xs font-semibold text-[var(--text-secondary)]">
                      {tierMatch.tier.label}
                    </span>
                  </div>
                </div>

                <div className="bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">승률</p>
                  <p
                    className="mt-1 text-xl sm:text-2xl font-black leading-none tabular-nums"
                    style={{ color: winRateColor }}
                  >
                    {tierMatch.hero.winRate.toFixed(1)}%
                  </p>
                  <div
                    aria-hidden="true"
                    className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${winBarWidth}%`,
                        backgroundColor: winRateColor,
                      }}
                    />
                  </div>
                </div>

                <div className="bg-[var(--bg-surface)] px-4 py-3.5 sm:px-5">
                  <p className="text-xs font-semibold text-[var(--text-muted)]">픽률</p>
                  <p className="mt-1 text-xl sm:text-2xl font-black leading-none tabular-nums text-[var(--text-primary)]">
                    {tierMatch.hero.pickRate.toFixed(1)}%
                  </p>
                </div>
              </div>
            ) : null}
          </header>

          {/* Balance Patch History Timeline */}
          <section className="py-10 border-b border-[var(--border-hairline)]">
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="type-body font-extrabold text-[var(--text-primary)]">
                역대 밸런스 변경 히스토리
              </h2>
              <span className="type-sm tabular-nums text-[var(--text-muted)]">
                총 {styledEntries.length}건
              </span>
            </div>

            {styledEntries.length > 0 ? (
              <div className="space-y-6">
                {styledEntries.map((entry) => {
                  const formattedDate = formatDateKST(entry.publishedAt, {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                  });
                  const showRoleVariant =
                    entry.label.replace(/\s+/g, "") !== profile.koName.replace(/\s+/g, "");

                  return (
                    <div
                      key={`${entry.patchId}-${entry.anchorId}`}
                      className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden"
                    >
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-[var(--border-hairline)] px-5 py-3.5">
                        <time className="type-sm font-semibold tabular-nums text-[var(--text-muted)] shrink-0">
                          {formattedDate}
                        </time>
                        <Link
                          href={`/patch/${entry.patchId}#${entry.anchorId}`}
                          prefetch={false}
                          className="type-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors duration-150 break-keep"
                        >
                          {replaceEnglishTitles(entry.patchTitle)}
                        </Link>
                        {showRoleVariant ? (
                          <span className="text-xs font-semibold text-[var(--text-muted)]">
                            ({entry.label})
                          </span>
                        ) : null}
                      </div>

                      <div
                        className="patch-content px-5 py-5 max-w-none"
                        dangerouslySetInnerHTML={{ __html: entry.renderedHtml }}
                      />

                      <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-5 py-2.5 flex justify-end">
                        <Link
                          href={`/patch/${entry.patchId}#${entry.anchorId}`}
                          prefetch={false}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors duration-150"
                        >
                          <span>전체 패치노트에서 보기</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
                <p className="type-body font-bold text-[var(--text-primary)]">
                  아직 등록된 밸런스 조정 이력이 없습니다
                </p>
                <p className="mt-2 type-sm text-[var(--text-muted)] break-keep">
                  {profile.koName}의 밸런스 패치가 올라오면 이곳에 시간순으로 자동 누적됩니다.
                </p>
              </div>
            )}
          </section>

          {/* Related Patch Mentions (Launches, Bug Fixes, Dev Visions) */}
          {relatedMentions.length > 0 ? (
            <section className="py-10 border-b border-[var(--border-hairline)]">
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="type-body font-extrabold text-[var(--text-primary)]">
                  관련 패치 · 업데이트 언급
                </h2>
                <span className="type-sm tabular-nums text-[var(--text-muted)]">
                  최근 {relatedMentions.length}건
                </span>
              </div>

              <ol className="border-y border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
                {relatedMentions.map((item) => (
                  <li key={item.patchId}>
                    <Link
                      href={`/patch/${item.patchId}`}
                      prefetch={false}
                      className="group flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-5 py-3.5 px-3 transition-colors duration-150 hover:bg-[var(--bg-surface)]"
                    >
                      <time className="sm:w-28 shrink-0 type-sm font-semibold tabular-nums text-[var(--text-muted)]">
                        {formatDateKST(item.publishedAt, {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                        })}
                      </time>
                      <span className="min-w-0 flex-1 truncate type-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-150">
                        {replaceEnglishTitles(item.patchTitle)}
                      </span>
                      <span
                        aria-hidden="true"
                        className="hidden sm:inline text-xs text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors duration-150"
                      >
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}

          {/* Same Role Hero Quick Navigation */}
          {sameRoleHeroes.length > 0 ? (
            <section className="pt-10">
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="type-sm font-extrabold text-[var(--text-primary)]">
                  다른 {roleLabel} 영웅 보기
                </h2>
                <Link
                  href="/tier-list"
                  className="text-xs font-bold text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-150"
                >
                  전체 티어표 →
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                {sameRoleHeroes.map((other) => (
                  <Link
                    key={other.slug}
                    href={`/hero/${other.slug}`}
                    className="inline-flex items-center gap-2 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors duration-150"
                  >
                    {other.iconUrl ? (
                      <img
                        src={other.iconUrl}
                        alt=""
                        width={20}
                        height={20}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-5 w-5 rounded-[2px] object-cover bg-[var(--bg-subtle)]"
                      />
                    ) : null}
                    <span>{other.koName}</span>
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </>
  );
}
