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
}

interface PatchListProps {
  patchLogs: PatchLog[];
}

export const PatchList = memo(function PatchList({ patchLogs }: PatchListProps) {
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
    <ol className="border-t border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
      {formattedPatchLogs.map((log) => (
        <li key={log.id}>
          <Link
            href={`/patch/${log.id}`}
            className="group flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 py-5 px-2 -mx-2 rounded-sm transition-colors duration-150 hover:bg-[var(--bg-surface)]"
          >
            <time
              className="sm:w-28 shrink-0 type-sm font-semibold tabular-nums whitespace-nowrap text-[var(--text-muted)]"
              title={log.formattedDate}
            >
              {log.dateLabel}
            </time>

            <span className="min-w-0 flex-1">
              <span className="block type-body font-bold text-[var(--text-primary)] tracking-tight group-hover:text-[var(--accent)] transition-colors duration-150 truncate">
                {replaceEnglishTitles(log.title)}
              </span>
              {typeof log.view_count === "number" ? (
                <span className="block mt-0.5 type-sm tabular-nums text-[var(--text-muted)]">
                  조회 {log.view_count.toLocaleString("ko-KR")}
                </span>
              ) : null}
            </span>

            <svg
              className="hidden sm:block w-4 h-4 shrink-0 text-[var(--text-muted)] transition-[transform,color] duration-150 group-hover:translate-x-1 group-hover:text-[var(--accent)]"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </li>
      ))}
    </ol>
  );
});
