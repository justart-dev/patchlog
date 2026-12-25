"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  HERO_ICONS,
  ROLE_LABELS,
  type HeroRole,
  type Tier,
} from "@/lib/tier-list";

type RoleFilter = "all" | HeroRole;
type SortKey = "winRate" | "pickRate";

const ROLE_FILTERS: { id: RoleFilter; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "vanguard", label: "뱅가드" },
  { id: "duelist", label: "듀얼리스트" },
  { id: "strategist", label: "스트래티지스트" },
];

const SORT_OPTIONS: { id: SortKey; label: string }[] = [
  { id: "winRate", label: "승률순" },
  { id: "pickRate", label: "픽률순" },
];

function getWinRateBarWidth(winRate: number): number {
  // 35%~65% 구간을 12%~100% 막대로 정규화해 영웅 간 격차를 직관적으로 비교
  const clamped = Math.min(65, Math.max(35, winRate));
  return Math.round(12 + ((clamped - 35) / 30) * 88);
}

function getWinRateColor(winRate: number): string {
  if (winRate >= 53) return "var(--semantic-buff)";
  if (winRate < 48) return "var(--accent)";
  return "var(--text-primary)";
}

export default function TierList({ tiers: source }: { tiers: Tier[] }) {
  const [role, setRole] = useState<RoleFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("winRate");
  const [query, setQuery] = useState("");

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = { all: 0 };
    for (const tier of source) {
      for (const hero of tier.heroes) {
        counts.all += 1;
        if (hero.role) counts[hero.role] = (counts[hero.role] ?? 0) + 1;
      }
    }
    return counts;
  }, [source]);

  const tiers = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return source
      .map((tier) => {
        const filtered = tier.heroes.filter((hero) => {
          if (role !== "all" && hero.role !== role) return false;
          if (!trimmed) return true;
          return (
            hero.koName.toLowerCase().includes(trimmed) ||
            hero.name.toLowerCase().includes(trimmed)
          );
        });

        const sorted = [...filtered].sort((a, b) =>
          sortBy === "pickRate"
            ? b.pickRate - a.pickRate || b.winRate - a.winRate
            : b.winRate - a.winRate || b.pickRate - a.pickRate
        );

        return { ...tier, heroes: sorted };
      })
      .filter((tier) => tier.heroes.length > 0);
  }, [role, sortBy, query, source]);

  return (
    <div className="space-y-8">
      {/* Cohesive Toolbar: Role Filter + Hero Search + Sort Switch */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="영웅 역할 필터"
          className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex sm:self-start rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 gap-1 sm:gap-0"
        >
          {ROLE_FILTERS.map((filter) => {
            const isActive = role === filter.id;
            return (
              <button
                key={filter.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setRole(filter.id)}
                className={`inline-flex items-center justify-center gap-2 rounded-[3px] px-3 sm:px-3.5 py-1.5 type-sm font-semibold transition-[background-color,color] duration-150 ${
                  isActive
                    ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--border-hairline)] dark:bg-[#242c3e] dark:ring-[var(--border-strong)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                }`}
              >
                <span>{filter.label}</span>
                <span
                  className={`tabular-nums text-xs ${
                    isActive ? "text-[var(--text-secondary)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  {roleCounts[filter.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-52">
            <svg
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 104.5 4.5a7.5 7.5 0 0012.15 12.15z"
              />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="영웅 이름 검색"
              aria-label="영웅 검색"
              className="w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 type-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>

          <div
            role="tablist"
            aria-label="정렬 기준"
            className="inline-flex self-start rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 shrink-0"
          >
            {SORT_OPTIONS.map((option) => {
              const isActive = sortBy === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSortBy(option.id)}
                  className={`rounded-[3px] px-3 py-1.5 type-sm font-semibold transition-[background-color,color] duration-150 ${
                    isActive
                      ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--border-hairline)] dark:bg-[#242c3e] dark:ring-[var(--border-strong)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Tier Jump Strip */}
      {tiers.length > 1 ? (
        <nav
          aria-label="티어 바로가기"
          className="flex items-center gap-1 overflow-x-auto pb-1 border-b border-[var(--border-hairline)]"
        >
          {tiers.map((tier) => (
            <a
              key={tier.id}
              href={`#tier-${tier.id}`}
              className="inline-flex items-center gap-2 px-3 py-2 type-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150 shrink-0"
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: tier.color }}
                aria-hidden="true"
              />
              <span>{tier.id} 티어</span>
              <span className="tabular-nums font-semibold text-[var(--text-muted)]">
                {tier.heroes.length}
              </span>
            </a>
          ))}
        </nav>
      ) : null}

      {tiers.length === 0 ? (
        <div className="border-y border-[var(--border-hairline)] py-16 text-center">
          <p className="type-body font-bold text-[var(--text-primary)]">
            조건에 맞는 영웅이 없습니다
          </p>
          <button
            type="button"
            onClick={() => {
              setRole("all");
              setQuery("");
            }}
            className="mt-4 px-4 py-2 surface-panel rounded-sm type-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-150"
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {tiers.map((tier) => (
            <section
              key={tier.id}
              id={`tier-${tier.id}`}
              className="scroll-mt-24 overflow-hidden rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              <div
                className="flex items-center gap-4 border-l-[4px] px-5 py-4 sm:px-6 border-b border-b-[var(--border-hairline)]"
                style={{ borderLeftColor: tier.color }}
              >
                <span
                  className="type-heading font-black leading-none tracking-tighter tabular-nums"
                  style={{ color: tier.color }}
                >
                  {tier.id}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="type-body font-extrabold text-[var(--text-primary)]">
                    {tier.label}
                  </h2>
                </div>
                <span className="type-sm font-semibold tabular-nums text-[var(--text-muted)]">
                  {tier.heroes.length}명
                </span>
              </div>

              <div className="-mb-px -mr-px grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                {tier.heroes.map((hero) => {
                  const iconSrc = HERO_ICONS[hero.slug] ?? hero.iconUrl;
                  const winBarWidth = getWinRateBarWidth(hero.winRate);
                  const winBarColor = getWinRateColor(hero.winRate);
                  return (
                    <Link
                      key={hero.slug}
                      href={`/hero/${hero.slug}`}
                      className="group flex h-full flex-col gap-4 border-b border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 transition-colors duration-150 hover:bg-[var(--bg-canvas)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)]"
                    >
                      <div className="flex items-center gap-3.5">
                        {iconSrc ? (
                          <img
                            src={iconSrc}
                            alt={hero.koName}
                            width={52}
                            height={52}
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="h-[52px] w-[52px] shrink-0 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] object-cover"
                          />
                        ) : (
                          <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] type-body font-black text-[var(--text-muted)]">
                            {hero.name.slice(0, 1)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate type-body font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-150">
                            {hero.koName}
                          </p>
                          <p className="truncate type-sm text-[var(--text-muted)]">
                            {hero.role ? ROLE_LABELS[hero.role] : ""}
                          </p>
                        </div>
                        <svg
                          className="h-4 w-4 shrink-0 text-[var(--text-muted)] opacity-50 transition-[transform,color,opacity] duration-150 group-hover:translate-x-0.5 group-hover:text-[var(--accent)] group-hover:opacity-100"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          aria-hidden="true"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>

                      <div className="mt-auto space-y-2.5 border-t border-[var(--border-hairline)] pt-3">
                        <div className="grid grid-cols-2 items-end gap-2">
                          <div className="min-w-0">
                            <p className="type-sm text-[var(--text-muted)]">승률</p>
                            <p
                              className="mt-0.5 type-body font-black tabular-nums"
                              style={{ color: winBarColor }}
                            >
                              {hero.winRate.toFixed(1)}%
                            </p>
                          </div>
                          <div className="min-w-0 text-right">
                            <p className="type-sm text-[var(--text-muted)]">픽률</p>
                            <p className="mt-0.5 type-body font-bold tabular-nums text-[var(--text-secondary)]">
                              {hero.pickRate.toFixed(1)}%
                            </p>
                          </div>
                        </div>

                        <div
                          aria-hidden="true"
                          className="h-[3px] w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]"
                        >
                          <div
                            className="h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                            style={{
                              width: `${winBarWidth}%`,
                              backgroundColor: winBarColor,
                            }}
                          />
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
