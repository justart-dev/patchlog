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
      setError(submitError instanceof Error ? submitError.message : "전송에 실패했습니다.");
    }
  };

  const inputClass =
    "w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 type-body text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none";
  const labelClass =
    "mb-2 block type-sm font-semibold text-[var(--text-secondary)]";

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className={`relative w-full surface-panel rounded-sm shadow-2xl p-6 sm:p-7 ${
          status === "done" ? "max-w-[380px]" : "max-w-md"
        }`}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="feedback-title"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="닫기"
          className="absolute right-4 top-4 text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text-primary)]"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        {status === "done" ? (
          <div className="text-center">
            <h2
              id="feedback-title"
              className="mb-2 type-body font-extrabold text-[var(--text-primary)]"
            >
              피드백을 잘 받았습니다
            </h2>
            <p className="mb-6 type-sm text-[var(--text-secondary)]">
              의견 남겨주셔서 감사합니다. 참고해서 살펴보겠습니다.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-sm bg-[var(--text-primary)] px-4 py-2.5 type-sm font-bold text-[var(--bg-canvas)] transition-colors duration-150 hover:bg-[var(--accent)] hover:text-white"
            >
              닫기
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <h2
              id="feedback-title"
              className="mb-1 type-body font-extrabold text-[var(--text-primary)]"
            >
              피드백 보내기
            </h2>
            <p className="mb-6 type-sm text-[var(--text-muted)]">
              불편한 점이나 개선사항을 알려주시면 반영하겠습니다.
            </p>

            <div className="mb-5">
              <span className={labelClass}>유형</span>
              <div
                role="tablist"
                aria-label="피드백 유형"
                className="inline-flex rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1"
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
                      className={`rounded-[3px] px-4 py-1.5 type-sm font-semibold transition-[background-color,color] duration-150 ${
                        isActive
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-4">
              <label className={labelClass} htmlFor="feedback-message">
                내용
              </label>
              <textarea
                id="feedback-message"
                ref={textareaRef}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                rows={4}
                maxLength={MAX_MESSAGE}
                placeholder="불편했던 점이나 개선 아이디어를 편하게 적어주세요."
                className={`${inputClass} resize-none`}
              />
              <p className="mt-1 text-right type-sm tabular-nums text-[var(--text-muted)]">
                {message.length} / {MAX_MESSAGE}
              </p>
            </div>

            <div className="mb-5">
              <label className={labelClass} htmlFor="feedback-email">
                이메일 (선택)
              </label>
              <input
                id="feedback-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="답변받을 이메일"
                className={inputClass}
              />
            </div>

            {error ? (
              <p className="mb-4 type-sm font-semibold text-[var(--accent)]">{error}</p>
            ) : null}

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-sm border border-[var(--border-hairline)] px-4 py-2.5 type-sm font-semibold text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={status === "sending"}
                className="flex-1 rounded-sm bg-[var(--accent)] px-4 py-2.5 type-sm font-bold text-white transition-colors duration-150 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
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
