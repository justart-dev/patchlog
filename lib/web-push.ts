import * as webpush from "web-push";
import { supabaseAdmin } from "./supabase-admin";
import { replaceEnglishTitles } from "@/app/utils/textReplacer";
import { buildCanonicalUrl } from "./site";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
  image?: string;
}

export interface PushSendResult {
  total: number;
  sent: number;
  failed: number;
  removed: number;
  skipped?: boolean;
  notification?: {
    title: string;
    body: string;
    url: string;
    category?: string;
    image?: string;
  };
}

interface StoredPushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

type PatchCategory =
  | "balance"
  | "season"
  | "dev-vision"
  | "art-vision"
  | "patch-notes"
  | "news";

const PATCH_COPY_BY_CATEGORY: Record<
  PatchCategory,
  { title: string; body: string }
> = {
  balance: {
    title: "새 밸런스 패치가 올라왔어요",
    body: "어떤 영웅이 강해지고 약해졌는지 한눈에 정리했어요.",
  },
  season: {
    title: "새 시즌 업데이트가 올라왔어요",
    body: "시작된 시즌의 주요 변경 사항과 보상을 살펴보세요.",
  },
  "dev-vision": {
    title: "개발자 노트가 올라왔어요",
    body: "개발팀이 직접 전하는 다음 업데이트 이야기를 읽어보세요.",
  },
  "art-vision": {
    title: "아트 비하인드가 올라왔어요",
    body: "개발팀의 아트 작업 이야기를 직접 확인해 보세요.",
  },
  "patch-notes": {
    title: "새 패치노트가 올라왔어요",
    body: "신규 상점 상품부터 이벤트까지, 새 소식을 한 번에 정리했어요.",
  },
  news: {
    title: "새 소식이 올라왔어요",
    body: "패치로그에 새로운 소식이 등록됐어요. 눌러서 확인해 보세요.",
  },
};

const MULTIPLE_PATCHES_BODY =
  "새 패치가 여러 개 올라왔어요. 목록에서 원하는 패치를 골라보세요.";

function classifyPatchTitle(rawTitle: string, translatedTitle: string): PatchCategory {
  const text = `${rawTitle} ${translatedTitle}`.toLowerCase();
  if (/dev vision|developer|개발자/.test(text)) return "dev-vision";
  if (/art vision|behind the scenes|아트 비전|비하인드/.test(text)) return "art-vision";
  if (/balance|밸런스/.test(text)) return "balance";
  if (/season|시즌/.test(text)) return "season";
  if (/patch notes|version \d+|패치노트|버전 \d+/.test(text)) return "patch-notes";
  return "news";
}

function formatPatchDateKST(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "";
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000);
  const year = kst.getUTCFullYear();
  const month = String(kst.getUTCMonth() + 1).padStart(2, "0");
  const day = String(kst.getUTCDate()).padStart(2, "0");
  return `${year}.${month}.${day}`;
}

function buildPatchOgImage(title: string, publishedAt: string): string {
  const date = formatPatchDateKST(publishedAt);
  const params = new URLSearchParams({ type: "patch", title });
  if (date) params.set("date", date);
  return buildCanonicalUrl(`/api/og?${params.toString()}`);
}

let vapidConfigured = false;

function configureVapid() {
  if (vapidConfigured) return;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject =
    process.env.VAPID_SUBJECT || "mailto:admin@patchlog.vercel.app";

  if (!publicKey || !privateKey) {
    throw new Error("Missing VAPID environment variables");
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  vapidConfigured = true;
}

export async function sendPushToAll(
  payload: PushPayload
): Promise<PushSendResult> {
  configureVapid();

  const { data, error } = await supabaseAdmin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth");

  if (error) {
    throw new Error(`Failed to load push subscriptions: ${error.message}`);
  }

  const subscriptions = (data || []) as StoredPushSubscription[];
  if (subscriptions.length === 0) {
    return { total: 0, sent: 0, failed: 0, removed: 0 };
  }

  const results = await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24, urgency: "normal" }
        );
        return "sent" as const;
      } catch (sendError) {
        const statusCode =
          typeof sendError === "object" &&
          sendError !== null &&
          "statusCode" in sendError
            ? Number((sendError as { statusCode?: number }).statusCode)
            : undefined;

        if (statusCode === 404 || statusCode === 410) {
          await supabaseAdmin
            .from("push_subscriptions")
            .delete()
            .eq("id", subscription.id);
          return "removed" as const;
        }

        console.error("Push send failed:", statusCode || "network error");
        return "failed" as const;
      }
    })
  );

  return {
    total: subscriptions.length,
    sent: results.filter((result) => result === "sent").length,
    failed: results.filter((result) => result === "failed").length,
    removed: results.filter((result) => result === "removed").length,
  };
}

export async function sendNewPatchNotifications(
  patchIds: string[]
): Promise<PushSendResult> {
  const uniqueIds = Array.from(new Set(patchIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { total: 0, sent: 0, failed: 0, removed: 0, skipped: true };
  }

  const { data, error } = await supabaseAdmin
    .from("steam_patch_logs")
    .select("id, title, published_at")
    .in("id", uniqueIds)
    .order("published_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load new patches for push: ${error.message}`);
  }

  if (!data || data.length === 0) {
    return { total: 0, sent: 0, failed: 0, removed: 0, skipped: true };
  }

  const latest = data[0] as {
    id: string;
    title: string | null;
    published_at: string;
  };
  const rawTitle = latest.title || "새 패치노트";
  const latestTitle = replaceEnglishTitles(rawTitle);
  const image = buildPatchOgImage(latestTitle, latest.published_at);
  const category = classifyPatchTitle(rawTitle, latestTitle);

  const payload: PushPayload =
    data.length === 1
      ? {
          title: PATCH_COPY_BY_CATEGORY[category].title,
          body: PATCH_COPY_BY_CATEGORY[category].body,
          url: `/patch/${latest.id}`,
          tag: `patch-${latest.id}`,
          image,
        }
      : {
          title: `새 패치 ${data.length}개가 올라왔어요`,
          body: MULTIPLE_PATCHES_BODY,
          url: "/patch",
          tag: `patch-${latest.id}`,
          image,
        };

  const result = await sendPushToAll(payload);
  return {
    ...result,
    notification: {
      title: payload.title,
      body: payload.body,
      url: payload.url,
      category,
      image: payload.image,
    },
  };
}
