"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { addStylesToHtml, sanitizeHtml } from "../../utils/htmlUtils";
import {
  wrapSkillsWithUnderline,
  replaceEnglishTitles,
  convertYouTubePreviewTags,
} from "../../utils/textReplacer";
import ErrorBoundary from "../../components/ErrorBoundary";
import dynamic from "next/dynamic";
import { formatDateKST } from "../../utils/dateFormatter";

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

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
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

  return (
    <div className="pt-24 pb-20">
      <div className="mx-auto w-full max-w-[820px] px-6 sm:px-10">
        <header className="pb-8 border-b border-[var(--border-hairline)]">
          <h1 className="text-[clamp(1.875rem,3.8vw,2.875rem)] font-black tracking-[-0.035em] leading-[1.12] text-[var(--text-primary)] break-keep">
            {replaceEnglishTitles(patchDetail.title)}
          </h1>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 type-sm tabular-nums text-[var(--text-muted)]">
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
        </header>

        <article className="py-10 sm:py-12 border-b border-[var(--border-hairline)]">
          <div className="patch-content prose prose-zinc dark:prose-invert max-w-none prose-h1:text-2xl prose-h1:font-black prose-h2:text-xl prose-h2:font-black prose-p:leading-relaxed prose-li:leading-relaxed prose-strong:text-[var(--accent)]">
            {patchDetail.translated_ko ? (
              <div
                dangerouslySetInnerHTML={{
                  __html: sanitizeHtml(
                    wrapSkillsWithUnderline(
                      convertYouTubePreviewTags(
                        addStylesToHtml(patchDetail.translated_ko)
                      ),
                      skillMap
                    )
                  ),
                }}
              />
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
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[var(--text-primary)] text-[var(--bg-canvas)] type-sm font-bold rounded-sm hover:bg-[var(--accent)] hover:text-white transition-colors duration-150"
            >
              <span>영문 원문 보기</span>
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
              className="group py-6 sm:pr-6 text-left transition-colors duration-150 hover:text-[var(--accent)]"
            >
              <p className="type-sm font-semibold text-[var(--text-muted)] mb-1">다음 패치</p>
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
              className="group py-6 sm:pl-6 text-left transition-colors duration-150 hover:text-[var(--accent)]"
            >
              <p className="type-sm font-semibold text-[var(--text-muted)] mb-1">이전 패치</p>
              <p className="type-body font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] truncate transition-colors duration-150">
                {replaceEnglishTitles(navigation.older.title)}
              </p>
            </button>
          ) : (
            <div className="py-6 sm:pl-6 opacity-50">
              <p className="type-sm font-semibold text-[var(--text-muted)] mb-1">가장 오래된 패치</p>
              <p className="type-body text-[var(--text-muted)]">더 이전 패치노트가 없습니다.</p>
            </div>
          )}
        </nav>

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
  );
}
