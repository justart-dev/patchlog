"use client";

import { useEffect, useState } from "react";

const LAST_VISIT_STORAGE_KEY = "patchlog-last-visit";

export interface RecentPatchSummary {
  id: string;
  title: string;
  publishedAt: string;
}

export default function NewPatchesBanner({
  patches,
}: {
  patches: RecentPatchSummary[];
}) {
  const [newPatches, setNewPatches] = useState<RecentPatchSummary[]>([]);

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(LAST_VISIT_STORAGE_KEY);
    } catch {
      // localStorage unavailable
    }

    const prev = raw ? Number(raw) : NaN;
    if (Number.isFinite(prev) && prev > 0) {
      setNewPatches(
        patches.filter((patch) => {
          const time = new Date(patch.publishedAt).getTime();
          return Number.isFinite(time) && time > prev;
        })
      );
    }

    // Defer the write so React StrictMode's double effect sees the same previous visit.
    const visitTimestamp = Date.now();
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(
          LAST_VISIT_STORAGE_KEY,
          String(visitTimestamp)
        );
      } catch {
        // localStorage unavailable
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [patches]);

  if (newPatches.length === 0) return null;

  const newPatchCountLabel =
    newPatches.length >= patches.length
      ? `${newPatches.length}+`
      : `${newPatches.length}`;

  return (
    <section
      aria-label="새 패치 알림"
      className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
    >
      <div className="mx-auto flex max-w-[1200px] items-center gap-2 px-6 py-2.5 sm:px-10">
        <span className="inline-flex shrink-0 items-center rounded-[2px] bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
          NEW
        </span>
        <p className="type-sm font-bold text-[var(--text-primary)] break-keep">
          마지막 방문 이후{" "}
          <span className="tabular-nums text-[var(--accent)]">
            {newPatchCountLabel}개
          </span>
          의 패치가 새로 올라왔어요
        </p>
      </div>
    </section>
  );
}
