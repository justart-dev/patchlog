import * as webpush from "web-push";
import { supabaseAdmin } from "./supabase-admin";
import { replaceEnglishTitles } from "@/app/utils/textReplacer";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag?: string;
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
  };
}

interface StoredPushSubscription {
  id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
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

  const latest = data[0] as { id: string; title: string | null };
  const latestTitle = replaceEnglishTitles(latest.title || "새 패치노트");

  const payload: PushPayload =
    data.length === 1
      ? {
          title: "새 패치노트가 올라왔어요",
          body: latestTitle,
          url: `/patch/${latest.id}`,
          tag: `patch-${latest.id}`,
        }
      : {
          title: `새 패치 ${data.length}개가 올라왔어요`,
          body: `가장 최근 · ${latestTitle}`,
          url: "/patch",
          tag: `patch-${latest.id}`,
        };

  const result = await sendPushToAll(payload);
  return {
    ...result,
    notification: {
      title: payload.title,
      body: payload.body,
      url: payload.url,
    },
  };
}
