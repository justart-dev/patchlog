"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const VAPID_PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "";

type AlertsState =
  | "checking"
  | "prompt"
  | "subscribed"
  | "denied"
  | "ios-install"
  | "in-app"
  | "unsupported"
  | "error";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function isIosDevice() {
  const ua = navigator.userAgent || "";
  const ios = /iPad|iPhone|iPod/.test(ua);
  const iPadOs = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  return ios || iPadOs;
}

function isStandaloneMode() {
  const standaloneMedia = window.matchMedia("(display-mode: standalone)").matches;
  const standaloneNavigator = Boolean(
    (navigator as Navigator & { standalone?: boolean }).standalone
  );
  return standaloneMedia || standaloneNavigator;
}

function isInAppBrowser() {
  const ua = navigator.userAgent || "";
  return /KAKAOTALK|NAVER|Instagram|Threads|FBAN|FBAV|Line\/|Twitter|TikTok|DaumApps|EverytimeApp/i.test(
    ua
  );
}

function getSupportIssue(): AlertsState | null {
  if (!VAPID_PUBLIC_KEY) return "unsupported";
  if (isInAppBrowser()) return "in-app";

  const ios = isIosDevice();
  if (ios && !isStandaloneMode()) return "ios-install";

  const supported =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;
  if (!supported) return ios ? "ios-install" : "unsupported";

  return null;
}

async function ensureSwRegistration() {
  const existing = await navigator.serviceWorker.getRegistration("/");
  if (!existing) {
    await navigator.serviceWorker.register("/sw.js");
  }
  return navigator.serviceWorker.ready;
}

const titleClass =
  "pr-8 text-[20px] font-extrabold leading-[1.3] tracking-[-0.03em] text-[var(--text-primary)] break-keep";
const bodyClass =
  "mt-3.5 text-[14.5px] leading-[1.65] text-[var(--text-secondary)] break-keep";
const primaryButtonClass =
  "h-11 w-full rounded-[10px] bg-[var(--accent)] px-[18px] text-[14px] font-bold text-white transition-[background-color,transform] duration-150 hover:bg-[var(--accent-hover)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)] disabled:cursor-not-allowed disabled:opacity-60";
const inkButtonClass =
  "h-11 rounded-[10px] bg-[var(--text-primary)] px-[18px] text-[14px] font-bold text-[var(--bg-surface)] transition-[opacity,transform] duration-150 hover:opacity-90 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60";
const softButtonClass =
  "h-11 rounded-[10px] bg-[var(--bg-subtle)] px-[18px] text-[14px] font-bold text-[var(--text-secondary)] transition-[background-color,color,transform] duration-150 hover:text-[var(--text-primary)] active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-60";

export default function PatchAlertsModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [state, setState] = useState<AlertsState>("checking");
  const [busy, setBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
      return;
    }
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Registration will be retried when the user enables alerts.
    });
  }, []);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    const previousOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const focusTimer = window.setTimeout(() => dialogRef.current?.focus(), 50);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.documentElement.style.overflow = previousOverflow;
      window.clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  const refreshState = useCallback(async () => {
    const issue = getSupportIssue();
    if (issue) {
      setState(issue);
      return;
    }

    if (Notification.permission === "denied") {
      setState("denied");
      return;
    }
    if (Notification.permission !== "granted") {
      setState("prompt");
      return;
    }

    try {
      const registration = await ensureSwRegistration();
      const subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        setState("prompt");
        return;
      }

      // Best-effort sync in case the server row was removed.
      void fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      }).catch(() => {});

      setState("subscribed");
    } catch {
      setState("prompt");
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setBusy(false);
    setErrorMessage(null);
    setState("checking");
    void refreshState();
  }, [open, refreshState]);

  if (!open) return null;

  const handleEnable = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMessage(null);

    try {
      const permission = await Notification.requestPermission();
      if (permission === "denied") {
        setState("denied");
        return;
      }
      if (permission !== "granted") {
        setState("prompt");
        return;
      }

      const registration = await ensureSwRegistration();
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        const subscribeOptions: PushSubscriptionOptionsInit = {
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
        };
        try {
          subscription = await registration.pushManager.subscribe(subscribeOptions);
        } catch {
          const stale = await registration.pushManager.getSubscription();
          if (stale) await stale.unsubscribe().catch(() => {});
          subscription = await registration.pushManager.subscribe(subscribeOptions);
        }
      }

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      });
      if (!response.ok) {
        throw new Error("Failed to save subscription");
      }

      setState("subscribed");
    } catch (error) {
      console.error(
        "Failed to enable push notifications:",
        error instanceof Error ? error.message : "unknown"
      );
      setErrorMessage("알림을 켜지 못했어요. 잠시 후 다시 시도해 주세요.");
      setState("error");
    } finally {
      setBusy(false);
    }
  };

  const handleDisable = async () => {
    if (busy) return;
    setBusy(true);
    setErrorMessage(null);

    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = registration
        ? await registration.pushManager.getSubscription()
        : null;

      if (subscription) {
        try {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ endpoint: subscription.endpoint }),
          });
        } catch {
          // Server cleans up stale endpoints on the next send.
        }
        await subscription.unsubscribe();
      }

      setState("prompt");
    } catch (error) {
      console.error(
        "Failed to disable push notifications:",
        error instanceof Error ? error.message : "unknown"
      );
      setErrorMessage("알림을 끄지 못했어요. 잠시 후 다시 시도해 주세요.");
      setState("error");
    } finally {
      setBusy(false);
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
        className="relative w-full max-w-[396px] rounded-[14px] bg-[var(--bg-surface)] px-[26px] pt-7 pb-6 text-[var(--text-primary)] shadow-[0_20px_50px_-20px_rgba(17,19,24,0.28),0_0_0_1px_rgba(17,19,24,0.06)] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.72),0_0_0_1px_rgba(255,255,255,0.07)] focus:outline-none"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="patch-alerts-title"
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

        {state === "checking" ? (
          <div className="flex items-center justify-center gap-2.5 py-10 text-[14px] text-[var(--text-muted)]">
            <span
              aria-hidden="true"
              className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent)]"
            />
            <span>확인하는 중이에요</span>
          </div>
        ) : null}

        {state === "prompt" ? (
          <>
            <h2 id="patch-alerts-title" className={titleClass}>
              새 패치 올라오면
              <br />
              알려드릴까요?
            </h2>
            <p className={bodyClass}>
              이 브라우저로 바로 보내드려요. 앱 설치 없이 언제든 끌 수 있어요.
            </p>

            <div className="mt-[22px]">
              <button
                type="button"
                onClick={handleEnable}
                disabled={busy}
                className={primaryButtonClass}
              >
                {busy ? "설정 중..." : "알림 받기"}
              </button>
            </div>
            <div className="mt-2.5 text-center">
              <button
                type="button"
                onClick={onClose}
                className="px-2 py-1 text-[13px] font-semibold text-[var(--text-muted)] transition-colors duration-150 hover:text-[var(--text-primary)]"
              >
                다음에
              </button>
            </div>
          </>
        ) : null}

        {state === "subscribed" ? (
          <>
            <h2 id="patch-alerts-title" className={titleClass}>
              알림이 켜져 있어요
            </h2>
            <p className={bodyClass}>
              새 패치가 올라오면 이 브라우저로 바로 알려드릴게요.
            </p>
            <div className="mt-[22px] flex gap-2">
              <button
                type="button"
                onClick={handleDisable}
                disabled={busy}
                className={`${softButtonClass} flex-1`}
              >
                {busy ? "끄는 중..." : "알림 끄기"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className={inkButtonClass}
              >
                닫기
              </button>
            </div>
          </>
        ) : null}

        {state === "denied" ? (
          <>
            <h2 id="patch-alerts-title" className={titleClass}>
              알림이 차단돼 있어요
            </h2>
            <p className={bodyClass}>
              주소창 왼쪽 사이트 설정에서 알림을{" "}
              <strong className="font-bold text-[var(--text-primary)]">허용</strong>
              으로 바꾼 뒤 다시 눌러주세요.
            </p>
            <div className="mt-[22px]">
              <button
                type="button"
                onClick={() => {
                  setState("checking");
                  void refreshState();
                }}
                className={`${inkButtonClass} w-full`}
              >
                다시 확인
              </button>
            </div>
          </>
        ) : null}

        {state === "ios-install" ? (
          <>
            <h2 id="patch-alerts-title" className={titleClass}>
              홈 화면에 추가해야
              <br />
              알림을 받을 수 있어요
            </h2>
            <div className="mt-4 flex flex-col gap-2 rounded-[10px] bg-[var(--bg-subtle)] px-4 py-3.5 text-[13.5px] leading-[1.5] text-[var(--text-secondary)]">
              <div>
                1. Safari 아래쪽{" "}
                <strong className="font-bold text-[var(--text-primary)]">공유</strong>{" "}
                버튼을 누르세요.
              </div>
              <div>
                2.{" "}
                <strong className="font-bold text-[var(--text-primary)]">
                  홈 화면에 추가
                </strong>
                를 선택하세요.
              </div>
              <div>3. 홈 화면 아이콘으로 열어 알림을 켜세요.</div>
            </div>
            <div className="mt-[22px]">
              <button
                type="button"
                onClick={onClose}
                className={`${inkButtonClass} w-full`}
              >
                확인
              </button>
            </div>
          </>
        ) : null}

        {state === "in-app" ? (
          <>
            <h2 id="patch-alerts-title" className={titleClass}>
              이 앱에서는 알림을
              <br />
              켤 수 없어요
            </h2>
            <p className={bodyClass}>
              크롬이나 사파리에서{" "}
              <strong className="font-bold text-[var(--text-primary)]">
                patchlog.vercel.app
              </strong>
              을 열어 켜주세요.
            </p>
            <div className="mt-[22px]">
              <button
                type="button"
                onClick={onClose}
                className={`${inkButtonClass} w-full`}
              >
                확인
              </button>
            </div>
          </>
        ) : null}

        {state === "unsupported" ? (
          <>
            <h2 id="patch-alerts-title" className={titleClass}>
              이 브라우저에서는
              <br />
              알림을 지원하지 않아요
            </h2>
            <p className={bodyClass}>
              크롬, 엣지, 사파리 최신 버전에서 다시 시도해 주세요.
            </p>
            <div className="mt-[22px]">
              <button
                type="button"
                onClick={onClose}
                className={`${inkButtonClass} w-full`}
              >
                확인
              </button>
            </div>
          </>
        ) : null}

        {state === "error" ? (
          <>
            <h2 id="patch-alerts-title" className={titleClass}>
              알림을 켜지 못했어요
            </h2>
            <p className={bodyClass}>
              {errorMessage || "잠시 후 다시 시도해 주세요."}
            </p>
            <div className="mt-[22px]">
              <button
                type="button"
                onClick={handleEnable}
                disabled={busy}
                className={primaryButtonClass}
              >
                {busy ? "설정 중..." : "다시 시도"}
              </button>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
