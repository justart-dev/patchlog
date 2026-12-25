"use client";

import { useEffect, useMemo, useState } from "react";
import { PatchList, type PatchLog } from "../components/patchList";
import StatusDisplay from "../components/StatusDisplay";
import { useUser, SignInButton } from "@clerk/nextjs";
import { formatDateKST, getKSTDayOfWeek } from "../utils/dateFormatter";
import { replaceEnglishTitles } from "../utils/textReplacer";
import type { LatestVideo } from "@/lib/marvel-latest-video";

interface PatchPageClientProps {
  patchLogs: PatchLog[];
  latestVideo: LatestVideo | null;
  loadError?: string | null;
}

type PatchCategory = "all" | "balance" | "patch" | "vision";

const CATEGORY_FILTERS: { id: PatchCategory; label: string }[] = [
  { id: "all", label: "전체" },
  { id: "balance", label: "밸런스" },
  { id: "patch", label: "패치노트" },
  { id: "vision", label: "개발자 노트" },
];

const dayLabels = ["일", "월", "화", "수", "목", "금", "토"];

function classifyPatch(title: string): Exclude<PatchCategory, "all"> {
  const normalized = `${title} ${replaceEnglishTitles(title)}`.toLowerCase();
  if (/밸런스|balance/.test(normalized)) return "balance";
  if (/개발자|dev\s*vision|art\s*vision|비전/.test(normalized)) return "vision";
  return "patch";
}

function PatternAnalysisContent({ patchLogs }: { patchLogs: PatchLog[] }) {
  const updateStats = useMemo(() => {
    if (!patchLogs || patchLogs.length === 0) {
      return {
        totalCount: 0,
        recentCount: 0,
        dayCounts: Array(7).fill(0) as number[],
        topDayCount: 0,
        topDayLabel: "",
      };
    }
    const recentLogs = patchLogs.slice(0, 30);
    const dayCounts = Array(7).fill(0) as number[];
    for (const log of recentLogs) {
      const day = getKSTDayOfWeek(log.published_at);
      dayCounts[day] += 1;
    }
    let topDayIndex = 0;
    for (let i = 1; i < dayCounts.length; i += 1) {
      if (dayCounts[i] > dayCounts[topDayIndex]) topDayIndex = i;
    }
    return {
      totalCount: patchLogs.length,
      recentCount: recentLogs.length,
      dayCounts,
      topDayCount: dayCounts[topDayIndex],
      topDayLabel: dayCounts[topDayIndex] > 0 ? dayLabels[topDayIndex] : "",
    };
  }, [patchLogs]);

  return (
    <div>
      <div className="flex items-end justify-between h-36 gap-2 mb-3">
        {dayLabels.map((day, index) => {
          const dayCount = updateStats.dayCounts[index] ?? 0;
          const height =
            dayCount === 0
              ? 8
              : Math.max(18, (dayCount / (updateStats.topDayCount || 1)) * 100);
          const isPeak = dayCount > 0 && dayCount === updateStats.topDayCount;
          return (
            <div key={day} className="flex-1 flex flex-col items-center">
              <span
                className={`mb-1.5 text-xs font-bold tabular-nums ${
                  isPeak ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`}
              >
                {dayCount > 0 ? dayCount : "·"}
              </span>
              <div className="w-full bg-[var(--bg-subtle)] rounded-t-[2px] relative flex items-end justify-center overflow-hidden h-24">
                <div
                  className={`w-full transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isPeak
                      ? "bg-[var(--accent)]"
                      : dayCount > 0
                        ? "bg-[var(--text-primary)]"
                        : "bg-[var(--border-hairline)]"
                  }`}
                  style={{ height: `${height}%` }}
                />
              </div>
              <span
                className={`mt-2 type-sm font-semibold tabular-nums ${
                  isPeak ? "text-[var(--text-primary)]" : "text-[var(--text-muted)]"
                }`}
              >
                {day}
              </span>
            </div>
          );
        })}
      </div>
      <p className="type-sm tabular-nums text-[var(--text-muted)]">
        {updateStats.topDayLabel ? (
          <>
            <span className="font-semibold text-[var(--text-primary)]">
              {updateStats.topDayLabel}요일
            </span>{" "}
            집중 ·{" "}
          </>
        ) : null}
        최근 {updateStats.recentCount}건 기준 (한국시간)
      </p>
    </div>
  );
}

export default function PatchPageClient({
  patchLogs,
  latestVideo,
  loadError,
}: PatchPageClientProps) {
  const { isSignedIn, isLoaded } = useUser();

  const [mounted, setMounted] = useState(false);
  const [category, setCategory] = useState<PatchCategory>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  const showAnalysis = mounted && isLoaded && isSignedIn;
  const showLockOverlay = mounted && isLoaded && !isSignedIn;

  const latestDate = useMemo(() => {
    if (!patchLogs || patchLogs.length === 0) return null;
    return new Date(Math.max(...patchLogs.map((log) => new Date(log.published_at).getTime())));
  }, [patchLogs]);

  const categoryCounts = useMemo(() => {
    const counts: Record<PatchCategory, number> = {
      all: patchLogs.length,
      balance: 0,
      patch: 0,
      vision: 0,
    };
    for (const log of patchLogs) {
      counts[classifyPatch(log.title)] += 1;
    }
    return counts;
  }, [patchLogs]);

  const filteredLogs = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return patchLogs.filter((log) => {
      if (category !== "all" && classifyPatch(log.title) !== category) {
        return false;
      }
      if (!trimmed) return true;
      const localized = replaceEnglishTitles(log.title).toLowerCase();
      return (
        localized.includes(trimmed) ||
        log.title.toLowerCase().includes(trimmed) ||
        formatDateKST(log.published_at, {
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).includes(trimmed)
      );
    });
  }, [patchLogs, category, query]);

  const isFiltered = category !== "all" || query.trim().length > 0;

  if (loadError) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 pt-24">
        <StatusDisplay title="오류 발생" message={loadError} variant="error" showHomeButton className="py-12" />
      </div>
    );
  }

  return (
    <div className="pt-24 pb-20">
      <div className="mx-auto w-full max-w-[1200px] px-6 sm:px-10">
        {/* Direct Editorial Masthead */}
        <header className="pb-8 border-b border-[var(--border-hairline)] flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tighter leading-none text-[var(--text-primary)]">
              MARVEL RIVALS
              <br />
              <span className="text-[var(--text-muted)]">PATCH ARCHIVE</span>
            </h1>
            <p className="mt-4 max-w-[56ch] type-body text-[var(--text-secondary)] break-keep">
              마블 라이벌즈 밸런스 조정과 시즌 업데이트를 한국어로 정리해 기록합니다.
            </p>
          </div>
          {latestDate ? (
            <p className="type-sm font-semibold tabular-nums text-[var(--text-muted)] shrink-0">
              최근 업데이트{" "}
              <span className="text-[var(--text-primary)]">
                {formatDateKST(latestDate, { year: "numeric", month: "2-digit", day: "2-digit" })}
              </span>
            </p>
          ) : null}
        </header>

        {patchLogs.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Editorial Side Rail: top on mobile, right rail on desktop */}
            <aside className="order-1 lg:order-2 lg:col-span-4 space-y-10 pb-10 border-b border-[var(--border-hairline)] lg:pb-0 lg:border-b-0 lg:pl-8 lg:border-l lg:border-[var(--border-hairline)]">
              <section>
                <h2 className="type-body font-extrabold text-[var(--text-primary)] mb-4">
                  공식 하이라이트
                </h2>
                {latestVideo ? (
                  <div className="aspect-video w-full rounded-sm overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                    <iframe
                      className="h-full w-full"
                      src={`${latestVideo.embedUrl}?rel=0`}
                      title={latestVideo.title}
                      loading="lazy"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <div className="aspect-video w-full flex items-center justify-center rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
                    <span className="type-sm text-[var(--text-muted)]">영상을 불러올 수 없습니다</span>
                  </div>
                )}
              </section>

              <section className="pt-8 border-t border-[var(--border-hairline)] relative">
                <h2 className="type-body font-extrabold text-[var(--text-primary)] mb-5">
                  요일별 업데이트 주기
                </h2>

                <div className="relative min-h-[180px]">
                  {showLockOverlay ? (
                    <div className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 text-center">
                      <p className="type-sm text-[var(--text-secondary)] mb-5 break-keep">
                        요일별 업데이트 주기 분석은 로그인 후 확인할 수 있습니다.
                      </p>
                      <SignInButton mode="modal">
                        <button
                          type="button"
                          className="px-5 py-2.5 bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white type-sm font-bold rounded-sm transition-colors duration-150"
                        >
                          로그인해서 보기
                        </button>
                      </SignInButton>
                    </div>
                  ) : showAnalysis ? (
                    <PatternAnalysisContent patchLogs={patchLogs} />
                  ) : (
                    <div className="flex items-end justify-between h-32 gap-2.5 opacity-25">
                      {[...Array(7)].map((_, i) => (
                        <div key={i} className="flex-1 bg-[var(--border-strong)] rounded-t-sm h-1/3" />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </aside>

            {/* Primary Archive Stream: below rail on mobile, left main column on desktop */}
            <section className="order-2 lg:order-1 lg:col-span-8">
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="type-body font-extrabold text-[var(--text-primary)]">
                  최신 업데이트 기록
                </h2>
                <span className="type-sm tabular-nums text-[var(--text-muted)]">
                  {isFiltered
                    ? `${filteredLogs.length}건 일치 · 최근 ${patchLogs.length}건 중`
                    : `최근 ${patchLogs.length}건`}
                </span>
              </div>

              {/* Connected Category Filter + Instant Search */}
              <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div
                  role="tablist"
                  aria-label="패치 분류 필터"
                  className="grid grid-cols-2 w-full sm:w-auto sm:inline-flex sm:self-start rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 gap-1 sm:gap-0"
                >
                  {CATEGORY_FILTERS.map((filter) => {
                    const isActive = category === filter.id;
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setCategory(filter.id)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-[3px] px-3 py-1.5 type-sm font-semibold transition-[background-color,color] duration-150 ${
                          isActive
                            ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                            : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span>{filter.label}</span>
                        <span className="tabular-nums text-xs text-[var(--text-muted)]">
                          {categoryCounts[filter.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-56">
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
                    placeholder="패치·시즌 검색"
                    aria-label="패치노트 검색"
                    className="w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] py-2 pl-9 pr-3 type-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-colors duration-150 focus:border-[var(--border-strong)] focus:outline-none"
                  />
                </div>
              </div>

              {filteredLogs.length > 0 ? (
                <PatchList patchLogs={filteredLogs} highlightLatest={!isFiltered} />
              ) : (
                <div className="border-y border-[var(--border-hairline)] py-14 text-center">
                  <p className="type-body font-bold text-[var(--text-primary)]">
                    조건에 맞는 패치노트가 없습니다
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategory("all");
                      setQuery("");
                    }}
                    className="mt-4 px-4 py-2 surface-panel rounded-sm type-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-150"
                  >
                    필터 초기화
                  </button>
                </div>
              )}

              <div className="flex justify-center pt-10">
                <button
                  type="button"
                  onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
                  className="px-6 py-2.5 surface-panel rounded-sm type-sm font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-[color,border-color] duration-150"
                >
                  맨 위로
                </button>
              </div>
            </section>
          </div>
        ) : (
          <div className="py-24 text-center border-b border-[var(--border-hairline)]">
            <h2 className="type-heading font-black text-[var(--text-primary)] mb-3">
              아직 등록된 패치노트가 없습니다
            </h2>
            <p className="type-body text-[var(--text-muted)]">
              새 업데이트가 수집되면 이곳에 자동으로 표시됩니다.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
