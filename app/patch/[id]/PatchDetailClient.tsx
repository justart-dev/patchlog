"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { addStylesToHtml, sanitizeHtml } from "../../utils/htmlUtils";
import {
  wrapSkillsWithUnderline,
  replaceEnglishTitles,
  convertYouTubePreviewTags,
} from "../../utils/textReplacer";
import ErrorBoundary from "../../components/ErrorBoundary";
import dynamic from "next/dynamic";
import { formatDateKST } from "../../utils/dateFormatter";
import {
  extractPatchHeroSections,
  injectHeroSectionAnchors,
} from "@/lib/hero-patches";
import PatchReactionPoll from "../../components/PatchReactionPoll";

const CommentSection = dynamic(() => import("../../components/CommentSection"), {
  loading: () => (
    <div className="h-32 animate-pulse rounded-sm bg-[var(--bg-subtle)]" />
  ),
  ssr: false,
});

interface PatchDetail {
  id: string;
  app_name: string;
  title: string;
  url: string;
  published_at: string;
  translated_ko: string;
  content: string;
  view_count?: number;
}

interface PatchNavigation {
  newer: { id: string; title: string } | null;
  older: { id: string; title: string } | null;
}

export default function PatchDetailClient({
  patchDetail,
  navigation,
  skillMap,
}: {
  patchDetail: PatchDetail;
  navigation: PatchNavigation;
  skillMap: Record<string, string>;
}) {
  const router = useRouter();
  const [viewCount, setViewCount] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const renderedHtml = useMemo(() => {
    if (!patchDetail.translated_ko) return "";
    const styled = sanitizeHtml(
      wrapSkillsWithUnderline(
        convertYouTubePreviewTags(addStylesToHtml(patchDetail.translated_ko)),
        skillMap
      )
    );
    const sections = extractPatchHeroSections(styled);
    return sections.length > 0 ? injectHeroSectionAnchors(styled, sections) : styled;
  }, [patchDetail.translated_ko, skillMap]);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (hash && hash.startsWith("hero-")) {
      const target = document.getElementById(hash);
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        target.classList.remove("hero-anchor-flash");
        void target.offsetWidth;
        target.classList.add("hero-anchor-flash");
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [patchDetail.id]);

  useEffect(() => {
    let rafId = 0;

    const applyProgress = () => {
      rafId = 0;
      const bar = progressBarRef.current;
      if (!bar) return;
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress =
        scrollable <= 0
          ? 0
          : Math.min(1, Math.max(0, window.scrollY / scrollable));
      bar.style.transform = `scaleX(${progress})`;
    };

    const scheduleProgress = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyProgress);
      }
    };

    applyProgress();
    window.addEventListener("scroll", scheduleProgress, { passive: true });
    window.addEventListener("resize", scheduleProgress, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleProgress);
      window.removeEventListener("resize", scheduleProgress);
    };
  }, []);

  useEffect(() => {
    const key = `patchlog-viewed:${patchDetail.id}`;
    if (localStorage.getItem(key)) {
      setViewCount(patchDetail.view_count ?? 0);
      return;
    }

    localStorage.setItem(key, new Date().toISOString());
    setViewCount((c) => (c ?? patchDetail.view_count ?? 0) + 1);
    fetch("/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ patchId: patchDetail.id }),
    }).catch(() => {
      // 뷰 집계 실패는 사용자 경험에 영향이 없도록 조용히 무시
    });
  }, [patchDetail.id, patchDetail.view_count]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // 클립보드 권한이 거부된 환경은 조용히 무시
    }
  };

  return (
    <>
      {/* Thin editorial reading progress rail under fixed header */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-16 z-[95] h-[2px] bg-transparent pointer-events-none [transform:translate3d(0,0,0)]"
      >
        <div
          ref={progressBarRef}
          className="h-full origin-left bg-[var(--accent)]"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      <div className="pt-24 pb-20">
        <div className="mx-auto w-full max-w-[820px] px-6 sm:px-10">
          <div className="mb-6">
            <Link
              href="/patch"
              prefetch={false}
              className="group inline-flex items-center gap-1.5 type-sm font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors duration-150"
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
              <span>패치 아카이브</span>
            </Link>
          </div>

          <header className="pb-8 border-b border-[var(--border-hairline)]">
            <h1 className="text-[clamp(1.875rem,3.8vw,2.875rem)] font-black tracking-[-0.025em] leading-[1.12] text-[var(--text-primary)] break-keep">
              {replaceEnglishTitles(patchDetail.title)}
            </h1>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 type-sm tabular-nums text-[var(--text-muted)]">
                <time>
                  게시일{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {formatDateKST(patchDetail.published_at, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </span>
                </time>
                <span aria-hidden="true">·</span>
                <span>
                  조회수{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    {viewCount !== null ? viewCount.toLocaleString("ko-KR") : "-"}
                  </span>
                </span>
              </div>

              <button
                type="button"
                onClick={handleCopyLink}
                className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 type-sm font-semibold text-[var(--text-secondary)] transition-[color,border-color] duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                {copied ? "링크 복사됨" : "링크 복사"}
              </button>
            </div>
          </header>

          <article className="py-10 sm:py-12 border-b border-[var(--border-hairline)]">
            <div className="patch-content max-w-none">
              {renderedHtml ? (
                <div dangerouslySetInnerHTML={{ __html: renderedHtml }} />
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="relative mb-6 h-12 w-12">
                    <div className="absolute inset-0 rounded-full border-4 border-[var(--border-hairline)]" />
                    <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-[var(--accent)]" />
                  </div>
                  <h2 className="type-body font-bold text-[var(--text-primary)] mb-2">
                    번역을 준비하고 있습니다
                  </h2>
                  <p className="max-w-xs mx-auto type-sm text-[var(--text-muted)]">
                    패치노트 번역이 완료되면 이 페이지에 바로 반영됩니다.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-16 pt-8 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <Link
                href="/patch"
                prefetch={false}
                className="group inline-flex items-center gap-2 type-sm font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-150"
              >
                <svg
                  className="w-4 h-4 transition-transform duration-150 group-hover:-translate-x-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M15 19l-7-7 7-7" />
                </svg>
                <span>패치노트 목록으로</span>
              </Link>

              <a
                href={patchDetail.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative inline-flex items-center gap-2 overflow-hidden px-5 py-2.5 bg-[var(--text-primary)] text-[var(--bg-canvas)] type-sm font-bold rounded-sm transition-[color,transform] duration-200 hover:text-white active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-bottom scale-y-0 bg-[var(--accent)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
                />
                <span className="relative z-10">영문 원문 보기</span>
                <span aria-hidden="true" className="relative z-10 text-xs">
                  ↗
                </span>
              </a>
            </div>
          </article>

          {/* Prev / Next Navigation */}
          <nav
            aria-label="이전 및 다음 패치노트"
            className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-hairline)] border-b border-[var(--border-hairline)]"
          >
            {navigation.newer ? (
              <button
                type="button"
                onClick={() => router.push(`/patch/${navigation.newer!.id}`)}
                className="group py-6 px-3 -mx-3 sm:px-0 sm:mx-0 sm:pr-6 text-left transition-colors duration-150 hover:bg-[var(--bg-surface)]"
              >
                <p className="type-sm font-semibold text-[var(--text-muted)] mb-1">
                  ← 다음 패치
                </p>
                <p className="type-body font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate transition-colors duration-150">
                  {replaceEnglishTitles(navigation.newer.title)}
                </p>
              </button>
            ) : (
              <div className="py-6 sm:pr-6 opacity-50">
                <p className="type-sm font-semibold text-[var(--text-muted)] mb-1">최신 패치</p>
                <p className="type-body text-[var(--text-muted)]">더 최신 패치노트가 없습니다.</p>
              </div>
            )}

            {navigation.older ? (
              <button
                type="button"
                onClick={() => router.push(`/patch/${navigation.older!.id}`)}
                className="group py-6 px-3 -mx-3 sm:px-0 sm:mx-0 sm:pl-6 text-left sm:text-right transition-colors duration-150 hover:bg-[var(--bg-surface)]"
              >
                <p className="type-sm font-semibold text-[var(--text-muted)] mb-1">
                  이전 패치 →
                </p>
                <p className="type-body font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate transition-colors duration-150">
                  {replaceEnglishTitles(navigation.older.title)}
                </p>
              </button>
            ) : (
              <div className="py-6 sm:pl-6 sm:text-right opacity-50">
                <p className="type-sm font-semibold text-[var(--text-muted)] mb-1">가장 오래된 패치</p>
                <p className="type-body text-[var(--text-muted)]">더 이전 패치노트가 없습니다.</p>
              </div>
            )}
          </nav>

          {/* Reaction Poll */}
          <PatchReactionPoll patchLogId={patchDetail.id} />

          {/* Comments Section */}
          <section id="comments" className="pt-10">
            <ErrorBoundary
              fallback={
                <div className="py-10 text-center text-[var(--text-muted)]">
                  <p className="mb-4 type-sm font-semibold">댓글을 불러오는 중 오류가 발생했습니다.</p>
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="px-5 py-2.5 surface-panel rounded-sm type-sm font-semibold text-[var(--text-primary)]"
                  >
                    다시 시도
                  </button>
                </div>
              }
            >
              <CommentSection patchLogId={patchDetail.id} />
            </ErrorBoundary>
          </section>
        </div>
      </div>
    </>
  );
}
