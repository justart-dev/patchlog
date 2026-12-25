"use client";

import { useEffect, useState } from "react";

const DISMISS_KEY = "patchlog-share-modal-dismissed";
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export default function ShareModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const dismissed = localStorage.getItem(DISMISS_KEY);
    if (dismissed) {
      const dismissedAt = parseInt(dismissed, 10);
      if (Date.now() - dismissedAt < SEVEN_DAYS) {
        return;
      }
    }
    const timer = setTimeout(() => {
      setIsOpen(true);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!isOpen) return;

    const scrollStyle = getComputedStyle(document.documentElement).overflow;
    document.documentElement.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.documentElement.style.overflow = scrollStyle;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, Date.now().toString());
    setIsOpen(false);
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        className="relative w-full max-w-md rounded-sm bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-6 shadow-2xl text-[var(--text-primary)] animate-hero-enter"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={handleClose}
          className="absolute top-4 right-4 inline-flex h-8 w-8 items-center justify-center rounded-sm text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors"
          aria-label="닫기"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>

        <h2 id="share-modal-title" className="text-lg font-extrabold mb-4 pr-8 break-keep">
          라이벌 여러분,
          <br />
          Patchlog를 이용해주셔서 감사합니다.
        </h2>

        <div className="space-y-3 type-sm text-[var(--text-secondary)] leading-relaxed break-keep">
          <p>
            지금까지 누적 <strong className="font-bold text-[var(--text-primary)]">5,000뷰를 넘겼어요</strong>.
            작지만 의미 있는 성과입니다! 🎉
          </p>
          <p>
            패치로그는 1인 개발자가 직접 만들고 운영하는 작은 프로젝트입니다.
          </p>
          <p>
            유지에는 조금씩 비용도 들고, 최근에는 한국어 유저가 줄어드는 것 같아 계속 운영할 수 있을지 고민이 되기도 합니다.
          </p>
          <p>
            그래도 찾아와 주시는 분들이 있는 한 조금 더 만들어 보고 싶습니다.
          </p>
          <p>
            도움이 되셨다면 주변의 마블 라이벌즈 플레이어들에게도 소개해 주세요.
          </p>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={handleDismiss}
            className="flex-1 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 type-sm font-semibold text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] transition-colors"
          >
            7일간 보지 않기
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="flex-1 rounded-sm bg-[var(--text-primary)] px-4 py-2.5 type-sm font-bold text-[var(--bg-canvas)] hover:bg-[var(--accent)] hover:text-white transition-colors"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}
