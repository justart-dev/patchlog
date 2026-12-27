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

const BENEFITS = [
  "새 패치가 올라오면 바로 알림을 받아요",
  "앱 설치나 회원가입 없이 한 번만 켜면 돼요",
  "브라우저 설정에서 언제든 끌 수 있어요",
];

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

const primaryButtonClass =
  "w-full rounded-sm bg-[var(--accent)] px-4 py-3 type-sm font-bold text-white transition-colors duration-150 hover:bg-[var(--accent-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)] disabled:cursor-not-allowed disabled:opacity-60";

const secondaryButtonClass =
  "w-full rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 type-sm font-bold text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60";

const infoBoxClass =
  "rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4";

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
      className="fixed inset-0 z-[220] flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-[420px] surface-panel rounded-sm shadow-2xl p-6 sm:p-7 focus:outline-none"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="patch-alerts-title"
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

        <div className="flex items-start gap-3 pr-7">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm bg-[var(--accent-surface)] text-[var(--accent)]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
            </svg>
          </span>
          <div className="min-w-0">
            <h2
              id="patch-alerts-title"
              className="type-body font-extrabold text-[var(--text-primary)]"
            >
              새 패치 알림 받기
            </h2>
            <p className="mt-1.5 type-sm text-[var(--text-secondary)] break-keep">
              새 패치가 올라오면 브라우저로 바로 알려드려요. 한 번만 켜두면 돼요.
            </p>
          </div>
        </div>

        <div className="mt-5">
          {state === "checking" ? (
            <div className="flex items-center justify-center gap-2.5 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-8 type-sm text-[var(--text-muted)]">
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--border-strong)] border-t-[var(--accent)]"
              />
              <span>알림 설정을 확인하고 있어요</span>
            </div>
          ) : null}

          {state === "prompt" ? (
            <>
              <ul className={`${infoBoxClass} space-y-2.5`}>
                {BENEFITS.map((benefit) => (
                  <li
                    key={benefit}
                    className="flex items-start gap-2.5 type-sm text-[var(--text-secondary)] break-keep"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-surface)] text-[var(--accent)]"
                    >
                      <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                        <path d="m5 12 4.5 4.5L19 6.5" />
                      </svg>
                    </span>
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={handleEnable}
                disabled={busy}
                className={`${primaryButtonClass} mt-4`}
              >
                {busy ? "알림 설정 중..." : "알림 받기"}
              </button>
              <p className="mt-3 text-center text-xs leading-relaxed text-[var(--text-muted)] break-keep">
                버튼을 누르고 브라우저에서 ‘알림 허용’을 선택해 주세요.
              </p>
            </>
          ) : null}

          {state === "subscribed" ? (
            <>
              <div className={`${infoBoxClass} flex items-start gap-3`}>
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white"
                >
                  <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 4.5 4.5L19 6.5" />
                  </svg>
                </span>
                <div className="min-w-0">
                  <p className="type-body font-bold text-[var(--text-primary)]">
                    알림이 켜져 있어요
                  </p>
                  <p className="mt-1 type-sm text-[var(--text-secondary)] break-keep">
                    이 브라우저로 새 패치가 올라오면 알려드릴게요.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDisable}
                disabled={busy}
                className={`${secondaryButtonClass} mt-4`}
              >
                {busy ? "끄는 중..." : "알림 끄기"}
              </button>
            </>
          ) : null}

          {state === "denied" ? (
            <>
              <div className={infoBoxClass}>
                <p className="type-body font-bold text-[var(--text-primary)]">
                  알림이 차단되어 있어요
                </p>
                <p className="mt-1.5 type-sm text-[var(--text-secondary)] break-keep">
                  브라우저 주소창 왼쪽의 자물쇠(또는 사이트 설정)에서 알림을
                  ‘허용’으로 바꾼 뒤 다시 확인해 주세요.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setState("checking");
                  void refreshState();
                }}
                className={`${secondaryButtonClass} mt-4`}
              >
                다시 확인
              </button>
            </>
          ) : null}

          {state === "ios-install" ? (
            <>
              <div className={infoBoxClass}>
                <p className="type-body font-bold text-[var(--text-primary)] break-keep">
                  아이폰은 홈 화면에 추가한 뒤 알림을 켤 수 있어요
                </p>
                <ol className="mt-2.5 space-y-2 type-sm text-[var(--text-secondary)] break-keep">
                  <li>1. 사파리 아래쪽의 공유 버튼을 눌러요.</li>
                  <li>2. ‘홈 화면에 추가’를 선택해요.</li>
                  <li>3. 홈 화면의 패치로그 아이콘으로 열어서 알림을 켜요.</li>
                </ol>
              </div>
              <button
                type="button"
                onClick={onClose}
                className={`${secondaryButtonClass} mt-4`}
              >
                확인
              </button>
            </>
          ) : null}

          {state === "in-app" ? (
            <>
              <div className={infoBoxClass}>
                <p className="type-body font-bold text-[var(--text-primary)] break-keep">
                  지금 앱 안에서는 알림을 켤 수 없어요
                </p>
                <p className="mt-1.5 type-sm text-[var(--text-secondary)] break-keep">
                  크롬이나 사파리에서{" "}
                  <span className="font-semibold text-[var(--text-primary)]">
                    patchlog.vercel.app
                  </span>
                  을 열어 알림을 켜주세요.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className={`${secondaryButtonClass} mt-4`}
              >
                확인
              </button>
            </>
          ) : null}

          {state === "unsupported" ? (
            <>
              <div className={infoBoxClass}>
                <p className="type-body font-bold text-[var(--text-primary)] break-keep">
                  이 브라우저에서는 알림을 지원하지 않아요
                </p>
                <p className="mt-1.5 type-sm text-[var(--text-secondary)] break-keep">
                  크롬, 엣지, 사파리 최신 버전에서 다시 시도해 주세요.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className={`${secondaryButtonClass} mt-4`}
              >
                확인
              </button>
            </>
          ) : null}

          {state === "error" ? (
            <>
              <div className={infoBoxClass}>
                <p className="type-sm text-[var(--text-secondary)] break-keep">
                  {errorMessage ||
                    "알림을 설정하지 못했어요. 잠시 후 다시 시도해 주세요."}
                </p>
              </div>
              <button
                type="button"
                onClick={handleEnable}
                disabled={busy}
                className={`${primaryButtonClass} mt-4`}
              >
                {busy ? "알림 설정 중..." : "다시 시도"}
              </button>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
