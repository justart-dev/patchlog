"use client";

import { useEffect, useMemo, useState } from "react";
import { PatchList, type PatchLog } from "../components/patchList";
import StatusDisplay from "../components/StatusDisplay";
import { useUser, SignInButton } from "@clerk/nextjs";
import { formatDateKST, getKSTDayOfWeek } from "../utils/dateFormatter";
import type { LatestVideo } from "@/lib/marvel-latest-video";

interface PatchPageClientProps {
  patchLogs: PatchLog[];
  latestVideo: LatestVideo | null;
  loadError?: string | null;
}

const dayLabels = ["일", "월", "화", "수", "목", "금", "토"];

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

  useEffect(() => {
    setMounted(true);
  }, []);

  const showAnalysis = mounted && isLoaded && isSignedIn;
  const showLockOverlay = mounted && isLoaded && !isSignedIn;

  const latestDate = useMemo(() => {
    if (!patchLogs || patchLogs.length === 0) return null;
    return new Date(Math.max(...patchLogs.map((log) => new Date(log.published_at).getTime())));
  }, [patchLogs]);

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
                        요일별 업데이트 주기 분석은
                        <br />
                        로그인 후 확인할 수 있습니다.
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
                  최근 {patchLogs.length}건
                </span>
              </div>

              <PatchList patchLogs={patchLogs} highlightLatest />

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
