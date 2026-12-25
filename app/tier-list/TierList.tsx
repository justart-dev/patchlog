"use client";

import { useMemo, useState } from "react";
import {
  HERO_ICONS,
  ROLE_LABELS,
  type HeroRole,
  type Tier,
} from "@/lib/tier-list";

type RoleFilter = "all" | HeroRole;

const ROLE_FILTERS: { id: RoleFilter; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "vanguard", label: "뱅가드" },
  { id: "duelist", label: "듀얼리스트" },
  { id: "strategist", label: "스트래티지스트" },
];

export default function TierList({ tiers: source }: { tiers: Tier[] }) {
  const [role, setRole] = useState<RoleFilter>("all");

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

  const tiers = useMemo(
    () =>
      source
        .map((tier) => ({
          ...tier,
          heroes:
            role === "all"
              ? tier.heroes
              : tier.heroes.filter((hero) => hero.role === role),
        }))
        .filter((tier) => tier.heroes.length > 0),
    [role, source]
  );

  return (
    <div className="space-y-8">
      {/* Connected Segmented Control for Role Filtering */}
      <div
        role="tablist"
        aria-label="영웅 역할 필터"
        className="inline-flex flex-wrap rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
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
              className={`inline-flex items-center gap-2 rounded-[3px] px-4 py-2 type-sm font-semibold transition-[background-color,color] duration-150 ${
                isActive
                  ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <span>{filter.label}</span>
              <span className="tabular-nums text-[var(--text-muted)]">
                {roleCounts[filter.id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-8">
        {tiers.map((tier) => (
          <section
            key={tier.id}
            className="overflow-hidden rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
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
                return (
                <div
                  key={hero.slug}
                  className="flex h-full flex-col gap-4 border-b border-r border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4 sm:p-5 transition-colors duration-150 hover:bg-[var(--bg-subtle)]/50"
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
                        className="h-[52px] w-[52px] shrink-0 rounded-sm bg-[var(--bg-subtle)] object-cover"
                      />
                    ) : (
                      <div className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-sm bg-[var(--bg-subtle)] type-body font-black text-[var(--text-muted)]">
                        {hero.name.slice(0, 1)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate type-body font-bold text-[var(--text-primary)]">
                        {hero.koName}
                      </p>
                      <p className="truncate type-sm text-[var(--text-muted)]">
                        {hero.role ? ROLE_LABELS[hero.role] : ""}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto grid grid-cols-2 items-end gap-2 border-t border-[var(--border-hairline)] pt-3">
                    <div className="min-w-0">
                      <p className="type-sm text-[var(--text-muted)]">승률</p>
                      <p className="mt-0.5 type-body font-black tabular-nums text-[var(--text-primary)]">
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
                </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
