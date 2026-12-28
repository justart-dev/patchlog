"use client";

import { useEffect, useRef, useState } from "react";

export default function ShareModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    setCopied(false);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 50);

    return () => {
      document.documentElement.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleShare = async () => {
    const shareUrl = window.location.origin;
    const shareData = {
      title: "패치로그 Patchlog - 마블 라이벌즈 한글 패치노트",
      text: "마블 라이벌즈 최신 패치노트와 영웅 티어표를 한국어로 빠르게 확인하세요.",
      url: shareUrl,
    };

    if (typeof navigator.share === "function") {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // 클립보드 권한이 거부된 환경은 조용히 무시
    }
  };

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-modal-title"
        className="relative w-full max-w-[420px] surface-panel rounded-sm p-6 sm:p-7 shadow-2xl text-[var(--text-primary)] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text-primary)]"
          aria-label="닫기"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        <div className="flex items-start gap-3 pr-7">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-[var(--accent-surface)] text-[var(--accent)]"
          >
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m3 11 18-5v12L3 14v-3z" />
              <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2
              id="notice-modal-title"
              className="type-body font-extrabold text-[var(--text-primary)] break-keep"
            >
              패치로그 공지사항
            </h2>
            <p className="mt-1 type-sm text-[var(--text-muted)] break-keep">
              라이벌 여러분, 이용해 주셔서 감사합니다.
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 type-sm text-[var(--text-secondary)] leading-relaxed break-keep">
          <p>
            지금까지 누적{" "}
            <strong className="font-bold text-[var(--text-primary)]">
              5,000뷰를 넘겼어요
            </strong>
            . 작지만 의미 있는 성과입니다!
          </p>
          <p>
            패치로그는 1인 개발자가 직접 만들고 운영하는 작은 프로젝트입니다.
            유지에는 조금씩 비용이 들지만, 찾아와 주시는 분들이 있는 한 계속
            개선하며 운영해 보려고 합니다.
          </p>
          <p>
            도움이 되셨다면 주변의 마블 라이벌즈 플레이어들에게도 소개해 주세요.
          </p>
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            type="button"
            onClick={handleShare}
            className="flex-1 rounded-sm bg-[var(--accent)] px-4 py-2.5 type-sm font-bold text-white transition-colors duration-150 hover:bg-[var(--accent-hover)]"
          >
            {copied ? "링크 복사됨" : "사이트 공유하기"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-5 py-2.5 type-sm font-bold text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
