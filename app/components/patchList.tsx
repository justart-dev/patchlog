import { memo, useMemo } from "react";
import Link from "next/link";
import { replaceEnglishTitles } from "../utils/textReplacer";
import { formatDateKST } from "../utils/dateFormatter";

export interface PatchLog {
  id: string;
  app_name: string;
  app_gid: string;
  title: string;
  published_at: string;
  content?: string;
  translated_ko?: string;
  capsule_image: string;
  view_count?: number;
  comment_count?: number;
  reaction_count?: number;
}

interface PatchListProps {
  patchLogs: PatchLog[];
  highlightLatest?: boolean;
}

export const PatchList = memo(function PatchList({
  patchLogs,
  highlightLatest = false,
}: PatchListProps) {
  const formattedPatchLogs = useMemo(() => {
    return patchLogs.map((log) => {
      const formattedDate = formatDateKST(log.published_at, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
      const dateLabel = formatDateKST(log.published_at, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });

      return {
        ...log,
        dateLabel,
        formattedDate,
      };
    });
  }, [patchLogs]);

  return (
    <ol className="border-y border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
      {formattedPatchLogs.map((log, index) => {
        const isLatest = highlightLatest && index === 0;
        return (
          <li key={log.id}>
            <Link
              href={`/patch/${log.id}`}
              className={`group flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 py-4 sm:py-5 px-3 sm:px-4 transition-colors duration-150 hover:bg-[var(--bg-surface)] ${
                isLatest ? "bg-[var(--bg-surface)]" : ""
              }`}
            >
              <time
                className={`sm:w-28 shrink-0 type-sm font-semibold tabular-nums whitespace-nowrap ${
                  isLatest ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                }`}
                title={log.formattedDate}
              >
                {log.dateLabel}
              </time>

              <span className="min-w-0 flex-1">
                <span
                  className={`block type-body tracking-tight group-hover:text-[var(--accent)] transition-colors duration-150 truncate ${
                    isLatest
                      ? "font-extrabold text-[var(--text-primary)]"
                      : "font-bold text-[var(--text-primary)]"
                  }`}
                >
                  {replaceEnglishTitles(log.title)}
                </span>
              </span>

              <span className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                <span className="inline-flex items-center gap-2 type-sm tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                  {typeof log.view_count === "number" ? (
                    <span>조회 {log.view_count.toLocaleString("ko-KR")}</span>
                  ) : null}
                  {typeof log.comment_count === "number" && log.comment_count > 0 ? (
                    <>
                      {typeof log.view_count === "number" ? (
                        <span aria-hidden="true" className="opacity-45">
                          ·
                        </span>
                      ) : null}
                      <span className="font-semibold text-[var(--text-secondary)]">
                        댓글 {log.comment_count.toLocaleString("ko-KR")}
                      </span>
                    </>
                  ) : null}
                  {typeof log.reaction_count === "number" && log.reaction_count > 0 ? (
                    <>
                      {typeof log.view_count === "number" ||
                      (typeof log.comment_count === "number" && log.comment_count > 0) ? (
                        <span aria-hidden="true" className="opacity-45">
                          ·
                        </span>
                      ) : null}
                      <span className="font-semibold text-[var(--text-secondary)]">
                        투표 {log.reaction_count.toLocaleString("ko-KR")}
                      </span>
                    </>
                  ) : null}
                </span>

                <svg
                  className="hidden sm:block w-4 h-4 shrink-0 text-[var(--text-muted)] transition-[transform,color] duration-150 group-hover:translate-x-1 group-hover:text-[var(--accent)]"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
});
