"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import FeedbackForm from "./FeedbackForm";

const FAN_DISTANCE = 60;

export default function FloatingActions() {
  const [open, setOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const handleBack = () => {
    setOpen(false);
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/");
  };

  const itemClass = (visible: boolean, delay: string) =>
    `absolute bottom-0 right-0 inline-flex items-center gap-2 whitespace-nowrap rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 type-sm font-semibold text-[var(--text-secondary)] shadow-md transition-[transform,opacity,color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] ${
      visible
        ? `opacity-100 ${delay}`
        : "pointer-events-none scale-90 opacity-0"
    }`;

  return (
    <>
      <div ref={containerRef} className="fixed bottom-5 right-5 z-[90] [transform:translate3d(0,0,0)] sm:bottom-6 sm:right-8">
        <div className="relative h-11 w-11">
          <button
            type="button"
            onClick={handleBack}
            className={itemClass(open, "delay-0")}
            style={{
              transform: open ? `translate(-${FAN_DISTANCE}px, 0)` : "translate(0, 0)",
            }}
            aria-hidden={!open}
            tabIndex={open ? 0 : -1}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            <span>뒤로</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setFeedbackOpen(true);
            }}
            className={itemClass(open, "delay-75")}
            style={{
              transform: open ? `translate(0, -${FAN_DISTANCE}px)` : "translate(0, 0)",
            }}
            aria-hidden={!open}
            tabIndex={open ? 0 : -1}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 6h16v12H4z" />
              <path d="m4 7 8 6 8-6" />
            </svg>
            <span>피드백</span>
          </button>

          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label={open ? "빠른 메뉴 닫기" : "빠른 메뉴 열기"}
            className="absolute bottom-0 right-0 inline-flex h-11 w-11 items-center justify-center rounded-sm bg-[var(--text-primary)] text-[var(--bg-canvas)] shadow-lg transition-colors duration-150 hover:bg-[var(--accent)] hover:text-white"
          >
            <span className="relative block h-[18px] w-[18px]">
              <svg
                className={`absolute inset-0 h-[18px] w-[18px] transition-[transform,opacity] duration-200 ${
                  open ? "rotate-90 scale-75 opacity-0" : "rotate-0 scale-100 opacity-100"
                }`}
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="7" height="7" rx="1" />
                <rect x="14" y="3" width="7" height="7" rx="1" />
                <rect x="3" y="14" width="7" height="7" rx="1" />
                <rect x="14" y="14" width="7" height="7" rx="1" />
              </svg>
              <svg
                className={`absolute inset-0 h-[18px] w-[18px] transition-[transform,opacity] duration-200 ${
                  open ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-75 opacity-0"
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            </span>
          </button>
        </div>
      </div>

      <FeedbackForm open={feedbackOpen} onClose={() => setFeedbackOpen(false)} />
    </>
  );
}
