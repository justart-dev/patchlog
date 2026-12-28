"use client";

import { useEffect, useRef, useState } from "react";

const TYPES = ["버그", "제안", "기타"] as const;
type FeedbackType = (typeof TYPES)[number];

const MAX_MESSAGE = 1000;

export default function FeedbackForm({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [type, setType] = useState<FeedbackType>("버그");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const timer = setTimeout(() => textareaRef.current?.focus(), 50);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.documentElement.style.overflow = previousOverflow;
      clearTimeout(timer);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (open) return;
    setStatus("idle");
    setError(null);
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (status === "sending") return;

    const trimmed = message.trim();
    if (trimmed.length < 5) {
      setError("내용을 5자 이상 적어주세요.");
      return;
    }

    setStatus("sending");
    setError(null);

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          message: trimmed,
          email: email.trim(),
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "전송에 실패했습니다.");
      }

      setStatus("done");
      setMessage("");
      setEmail("");
    } catch (submitError) {
      setStatus("idle");
      setError(
        submitError instanceof Error ? submitError.message : "전송에 실패했습니다."
      );
    }
  };

  const fieldClass =
    "w-full rounded-[10px] border-[1.5px] border-transparent bg-[var(--bg-subtle)] px-3.5 py-3 text-[14px] leading-[1.55] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] transition-[border-color,background-color] duration-150 focus:border-[var(--text-primary)] focus:bg-[var(--bg-surface)] focus:outline-none";

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-[396px] rounded-[14px] bg-[var(--bg-surface)] px-[26px] pt-7 pb-6 text-[var(--text-primary)] shadow-[0_20px_50px_-20px_rgba(17,19,24,0.28),0_0_0_1px_rgba(17,19,24,0.06)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.72),0_0_0_1px_rgba(255,255,255,0.07)]"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute right-[18px] top-[18px] inline-flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-[var(--text-muted)] transition-[background-color,color] duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        {status === "done" ? (
          <>
            <h2
              id="feedback-title"
              className="pr-8 text-[20px] font-extrabold leading-[1.3] tracking-[-0.03em] text-[var(--text-primary)] break-keep"
            >
              잘 받았어요
            </h2>
            <p className="mt-3.5 text-[14.5px] leading-[1.65] text-[var(--text-secondary)] break-keep">
              남겨주신 내용 확인해서 반영할게요. 고맙습니다.
            </p>
            <div className="mt-[22px]">
              <button
                type="button"
                onClick={onClose}
                className="h-11 w-full rounded-[10px] bg-[var(--text-primary)] px-[18px] text-[14px] font-bold text-[var(--bg-surface)] transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.985]"
              >
                닫기
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <h2
              id="feedback-title"
              className="pr-8 text-[20px] font-extrabold leading-[1.3] tracking-[-0.03em] text-[var(--text-primary)] break-keep"
            >
              의견 남기기
            </h2>
            <p className="mt-3.5 text-[14.5px] leading-[1.65] text-[var(--text-secondary)] break-keep">
              오역, 버그, 기능 제안 뭐든 편하게 적어주세요.
            </p>

            <div
              role="tablist"
              aria-label="유형"
              className="mt-[18px] flex gap-1.5"
            >
              {TYPES.map((option) => {
                const isActive = type === option;
                return (
                  <button
                    key={option}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setType(option)}
                    className={`rounded-full px-3.5 py-[7px] text-[13px] font-semibold transition-[background-color,color] duration-150 ${
                      isActive
                        ? "bg-[var(--text-primary)] text-[var(--bg-surface)]"
                        : "bg-[var(--bg-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            <div className="relative mt-3">
              <textarea
                ref={textareaRef}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                maxLength={MAX_MESSAGE}
                aria-label="의견 내용"
                placeholder="불편했던 점이나 고칠 부분을 적어주세요."
                className={`${fieldClass} block min-h-[112px] resize-none pb-7`}
              />
              <span className="pointer-events-none absolute bottom-[9px] right-3 text-[11.5px] tabular-nums text-[var(--text-muted)]">
                {message.length}/{MAX_MESSAGE}
              </span>
            </div>

            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-label="답변받을 이메일 (선택)"
              placeholder="답변받을 이메일 (선택)"
              className={`${fieldClass} mt-2 h-11 py-0`}
            />

            {error ? (
              <p className="mt-3 text-[13px] font-semibold text-[var(--accent)]">
                {error}
              </p>
            ) : null}

            <div className="mt-[22px] flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-[10px] bg-[var(--bg-subtle)] px-[18px] text-[14px] font-bold text-[var(--text-secondary)] transition-[background-color,color,transform] duration-150 hover:text-[var(--text-primary)] active:scale-[0.985]"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={status === "sending"}
                className="h-11 flex-1 rounded-[10px] bg-[var(--text-primary)] px-[18px] text-[14px] font-bold text-[var(--bg-surface)] transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {status === "sending" ? "보내는 중..." : "보내기"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
