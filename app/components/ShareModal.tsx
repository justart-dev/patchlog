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

  const handleCopyLink = async () => {
    const shareUrl = window.location.origin;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
      return;
    } catch {
      // Clipboard API가 막힌 환경에서 execCommand로 대체
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = shareUrl;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(textarea);
      if (ok) {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // 클립보드 권한이 거부된 환경은 조용히 무시
    }
  };

  return (
    <div
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/55 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-modal-title"
        className="relative w-full max-w-[396px] rounded-[14px] bg-[var(--bg-surface)] px-[26px] pt-7 pb-6 text-[var(--text-primary)] shadow-[0_20px_50px_-20px_rgba(17,19,24,0.28),0_0_0_1px_rgba(17,19,24,0.06)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.72),0_0_0_1px_rgba(255,255,255,0.07)] focus:outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-[18px] top-[18px] inline-flex h-[30px] w-[30px] items-center justify-center rounded-[8px] text-[var(--text-muted)] transition-[background-color,color] duration-150 hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          aria-label="닫기"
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

        <h2
          id="notice-modal-title"
          className="pr-8 text-[20px] font-extrabold leading-[1.3] tracking-[-0.03em] text-[var(--text-primary)] break-keep"
        >
          패치로그를 찾아주셔서 감사합니다
        </h2>

        <p className="mt-3.5 text-[14.5px] leading-[1.65] text-[var(--text-secondary)] break-keep">
          누적 조회수가{" "}
          <strong className="font-bold text-[var(--text-primary)]">5,000</strong>
          을 넘겼어요.
        </p>
        <p className="mt-2.5 text-[14.5px] leading-[1.65] text-[var(--text-secondary)] break-keep">
          혼자 만들고 유지하는 작은 프로젝트인데, 꾸준히 찾아와 주셔서 계속
          업데이트하고 있습니다.
        </p>
        <p className="mt-2.5 text-[14.5px] leading-[1.65] text-[var(--text-secondary)] break-keep">
          주변에 마블 라이벌즈 하시는 분 있으면 편하게 공유해 주세요.
        </p>

        <div className="mt-[22px] flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-[10px] bg-[var(--bg-subtle)] px-[18px] text-[14px] font-bold text-[var(--text-secondary)] transition-[background-color,color,transform] duration-150 hover:text-[var(--text-primary)] active:scale-[0.985]"
          >
            닫기
          </button>
          <button
            type="button"
            onClick={handleCopyLink}
            className="h-11 flex-1 rounded-[10px] bg-[var(--text-primary)] px-[18px] text-[14px] font-bold text-[var(--bg-surface)] transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.985]"
          >
            {copied ? "복사됐어요" : "링크 복사"}
          </button>
        </div>
      </div>
    </div>
  );
}
