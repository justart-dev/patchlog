"use client";

import { useEffect, useState } from "react";

type ReactionType = "good" | "ok" | "bad";

interface ReactionState {
  counts: Record<ReactionType, number>;
  total: number;
  myReaction: ReactionType | null;
}

const OPTIONS: {
  id: ReactionType;
  emoji: string;
  label: string;
  barColor: string;
  activeClass: string;
}[] = [
  {
    id: "good",
    emoji: "👍",
    label: "좋아요",
    barColor: "var(--semantic-buff)",
    activeClass:
      "border-[var(--semantic-buff)] bg-[var(--semantic-buff-surface)] text-[var(--semantic-buff)]",
  },
  {
    id: "ok",
    emoji: "😐",
    label: "무난해요",
    barColor: "var(--text-primary)",
    activeClass:
      "border-[var(--text-primary)] bg-[var(--bg-subtle)] text-[var(--text-primary)]",
  },
  {
    id: "bad",
    emoji: "👎",
    label: "별로에요",
    barColor: "var(--accent)",
    activeClass:
      "border-[var(--accent)] bg-[var(--accent-surface)] text-[var(--accent)]",
  },
];

export default function PatchReactionPoll({
  patchLogId,
}: {
  patchLogId: string;
}) {
  const [state, setState] = useState<ReactionState>({
    counts: { good: 0, ok: 0, bad: 0 },
    total: 0,
    myReaction: null,
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/patch-reactions?patch_log_id=${encodeURIComponent(patchLogId)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active || !data?.success) return;
        setState({
          counts: data.counts,
          total: data.total,
          myReaction: data.myReaction,
        });
      })
      .catch(() => {
        // 투표 조회 실패는 본문 열람에 영향 없도록 조용히 무시
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [patchLogId]);

  const handleVote = async (reaction: ReactionType) => {
    if (busy || loading) return;

    const prev = state;
    const nextCounts = { ...state.counts };
    let nextMy: ReactionType | null = reaction;

    if (state.myReaction === reaction) {
      nextCounts[reaction] = Math.max(0, nextCounts[reaction] - 1);
      nextMy = null;
    } else {
      if (state.myReaction) {
        nextCounts[state.myReaction] = Math.max(0, nextCounts[state.myReaction] - 1);
      }
      nextCounts[reaction] += 1;
    }

    const nextTotal = nextCounts.good + nextCounts.ok + nextCounts.bad;
    setState({ counts: nextCounts, total: nextTotal, myReaction: nextMy });
    setBusy(true);

    try {
      const res = await fetch("/api/patch-reactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patch_log_id: patchLogId, reaction }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        setState(prev);
        return;
      }
      setState({
        counts: data.counts,
        total: data.total,
        myReaction: data.myReaction,
      });
    } catch {
      setState(prev);
    } finally {
      setBusy(false);
    }
  };

  const showResults = state.myReaction !== null || state.total > 0;

  return (
    <section
      aria-label="이번 패치 반응 투표"
      className="py-8 border-b border-[var(--border-hairline)]"
    >
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="type-body font-extrabold text-[var(--text-primary)]">
          이번 패치 어떤가요?
        </h2>
        {state.total > 0 ? (
          <span className="type-sm font-semibold tabular-nums text-[var(--text-muted)]">
            {state.total.toLocaleString("ko-KR")}명 참여
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {OPTIONS.map((option) => {
          const count = state.counts[option.id];
          const percent =
            state.total > 0 ? Math.round((count / state.total) * 100) : 0;
          const isSelected = state.myReaction === option.id;

          return (
            <button
              key={option.id}
              type="button"
              disabled={loading || busy}
              aria-pressed={isSelected}
              onClick={() => handleVote(option.id)}
              className={`relative overflow-hidden rounded-[8px] border px-3.5 py-3 text-left transition-[border-color,background-color,color,transform] duration-150 active:scale-[0.985] disabled:opacity-60 ${
                isSelected
                  ? option.activeClass
                  : "border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              <div className="relative z-10 flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-[14px] font-bold">
                  <span aria-hidden="true" className="text-[16px] leading-none">
                    {option.emoji}
                  </span>
                  <span>{option.label}</span>
                </span>
                {showResults ? (
                  <span className="text-[13px] font-semibold tabular-nums opacity-80">
                    {state.total > 0 ? `${percent}%` : "0%"}
                  </span>
                ) : null}
              </div>

              {showResults ? (
                <div className="relative z-10 mt-2 h-[3px] w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                  <div
                    className="h-full rounded-full transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      width: `${percent}%`,
                      backgroundColor: option.barColor,
                    }}
                  />
                </div>
              ) : null}

              {showResults && state.total > 0 ? (
                <p className="relative z-10 mt-1.5 text-[12px] tabular-nums text-[var(--text-muted)]">
                  {count.toLocaleString("ko-KR")}표
                </p>
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
