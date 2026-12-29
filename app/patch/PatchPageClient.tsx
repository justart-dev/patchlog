"use client";

import { useMemo } from "react";
import Link from "next/link";
import { PatchList, type PatchLog } from "../components/patchList";
import StatusDisplay from "../components/StatusDisplay";
import { formatDateKST, getKSTDayOfWeek } from "../utils/dateFormatter";
import { replaceEnglishTitles } from "../utils/textReplacer";
import type { LatestVideo } from "@/lib/marvel-latest-video";
import type { RecentCommentItem } from "@/lib/community";
import NewPatchesBanner, { type RecentPatchSummary } from "../components/NewPatchesBanner";

interface PatchPageClientProps {
  patchLogs: PatchLog[];
  latestVideo: LatestVideo | null;
  recentPatches: RecentPatchSummary[];
  recentComments?: RecentCommentItem[];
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
  recentPatches,
  recentComments = [],
  loadError,
}: PatchPageClientProps) {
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
    <div className="pt-16 pb-20">
      <NewPatchesBanner patches={recentPatches} />
      <div className="mx-auto w-full max-w-[1200px] px-6 pt-8 sm:px-10">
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

              <section className="pt-8 border-t border-[var(--border-hairline)]">
                <h2 className="type-body font-extrabold text-[var(--text-primary)] mb-5">
                  요일별 업데이트 주기
                </h2>

                <PatternAnalysisContent patchLogs={patchLogs} />
              </section>

              <section className="pt-8 border-t border-[var(--border-hairline)]">
                <h2 className="type-body font-extrabold text-[var(--text-primary)]">
                  새 패치 알림
                </h2>
                <p className="mt-1.5 type-sm text-[var(--text-secondary)] break-keep">
                  새 패치가 올라오면 브라우저로 바로 알려드려요.
                </p>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event("patchlog:open-alerts"))}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[var(--accent)] px-4 py-2.5 type-sm font-bold text-white transition-colors duration-150 hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                  </svg>
                  <span>알림 받기</span>
                </button>
              </section>

              {recentComments.length > 0 ? (
                <section className="pt-8 border-t border-[var(--border-hairline)]">
                  <h2 className="type-body font-extrabold text-[var(--text-primary)] mb-4">
                    최근 댓글
                  </h2>
                  <ul className="divide-y divide-[var(--border-hairline)] border-y border-[var(--border-hairline)]">
                    {recentComments.map((comment) => (
                      <li key={comment.id}>
                        <Link
                          href={`/patch/${comment.patchLogId}#comments`}
                          prefetch={false}
                          className="group block py-3 transition-colors duration-150 hover:bg-[var(--bg-surface)] px-2 -mx-2 rounded-sm"
                        >
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 min-w-0">
                              <span className="truncate text-[13px] font-bold text-[var(--text-primary)]">
                                {comment.authorName}
                              </span>
                              {comment.isAdmin ? (
                                <span className="shrink-0 text-[11px] font-bold text-[var(--accent)]">
                                  운영자
                                </span>
                              ) : null}
                            </span>
                            <time className="shrink-0 text-[12px] tabular-nums text-[var(--text-muted)]">
                              {formatDateKST(comment.createdAt, {
                                month: "2-digit",
                                day: "2-digit",
                              })}
                            </time>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[13.5px] leading-[1.45] text-[var(--text-secondary)] break-keep">
                            {comment.content}
                          </p>
                          <p className="mt-1 truncate text-[12px] text-[var(--text-muted)] group-hover:text-[var(--accent)] transition-colors duration-150">
                            {replaceEnglishTitles(comment.patchTitle)}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </aside>

            {/* Primary Archive Stream: below rail on mobile, left main column on desktop */}
            <section
              id="patch-list"
              className="order-2 lg:order-1 lg:col-span-8 scroll-mt-24"
            >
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
