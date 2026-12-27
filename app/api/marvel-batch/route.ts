import { NextResponse } from "next/server";
import { BatchLogger } from "@/lib/batch-logger";
import { submitToIndexNow } from "@/lib/indexnow";
import { isAdminAuthorized } from "@/lib/comment-auth";
import { sendNewPatchNotifications } from "@/lib/web-push";

// Vercel 서버리스 함수 타임아웃 확장 (Fluid Compute: Hobby 최대 300초)
// 코드의 maxDuration이 대시보드 설정보다 우선하므로 여기서 300으로 명시한다.
export const maxDuration = 300;

async function runBatch(request: Request) {
  // 인증 실패 시 DB 로그를 쓰지 않고 즉시 거부 (로그 테이블 DoS 방지)
  if (!isAdminAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 현재 요청의 host 정보를 사용하여 baseUrl 동적 생성
  const host = request.headers.get("host") || "localhost:3000";
  const protocol = process.env.NODE_ENV === "production" ? "https" : "http";

  const baseUrl = process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : `${protocol}://${host}`;

  // 인증 통과 후에만 배치 실행 시작 로그 기록
  const logId = await BatchLogger.logStart("marvel-rivals-batch", {
    userAgent: request.headers.get("user-agent"),
    isVercelCron: true,
    authHeader: "provided",
  });

  try {
    // 1단계: 패치 데이터 업데이트 (직접 호출)

    // 내부 API 로직을 직접 사용
    const { POST: updatePost } = await import("../marvel-patch-update/route");
    const mockUpdateRequest = new Request(
      `${baseUrl}/api/marvel-patch-update`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.CRON_SECRET}`,
        },
      }
    );
    const updateResponse = await updatePost(mockUpdateRequest);
    const updateResult = await updateResponse.json();

    if (!updateResponse.ok) {
      throw new Error(`Update failed: ${updateResponse.status}`);
    }

    // 2단계: 공식 홈페이지 본문 크롤링
    const { POST: crawlPost } = await import("../marvel-patch-crawl/route");
    const mockCrawlRequest = new Request(
      `${baseUrl}/api/marvel-patch-crawl`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.CRON_SECRET}`,
        },
      }
    );
    const crawlResponse = await crawlPost(mockCrawlRequest);
    const crawlResult = await crawlResponse.json();

    if (!crawlResponse.ok) {
      throw new Error(`Crawl failed: ${crawlResponse.status}`);
    }

    // 3단계: 번역 처리
    const { POST: translatePost } = await import(
      "../marvel-patch-translate/route"
    );
    const mockTranslateRequest = new Request(
      `${baseUrl}/api/marvel-patch-translate`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${process.env.CRON_SECRET}`,
        },
      }
    );
    const translateResponse = await translatePost(mockTranslateRequest);
    const translateResult = await translateResponse.json();

    if (!translateResponse.ok) {
      throw new Error(`Translation failed: ${translateResponse.status}`);
    }

    // 번역 대상이 있었는데 하나도 번역되지 않은 경우 경고 로그
    if (translateResult.totalLogs > 0 && translateResult.translatedCount === 0) {
      console.warn(
        `Warning: ${translateResult.totalLogs} patches found but 0 translated. Check OpenAI API key and model configuration.`
      );
    }

    // 4단계: 새로 번역된 패치를 검색엔진에 즉시 알린다 (패치 당일 인덱싱)
    const translatedIds: string[] = Array.isArray(translateResult.results)
      ? translateResult.results
          .filter((item: { status?: string }) => item?.status === "success")
          .map((item: { id: string }) => item.id)
      : [];

    const indexNowResult =
      translatedIds.length > 0
        ? await submitToIndexNow([
            "/patch",
            ...translatedIds.map((id) => `/patch/${id}`),
          ])
        : { submitted: 0, ok: true };

    // 5단계: 새로 번역된 패치를 브라우저 푸시로 구독자에게 알린다
    const pushResult =
      translatedIds.length > 0
        ? await sendNewPatchNotifications(translatedIds).catch((pushError) => {
            console.error("Push notification failed:", pushError);
            return {
              total: 0,
              sent: 0,
              failed: 0,
              removed: 0,
              skipped: true,
              error:
                pushError instanceof Error ? pushError.message : "Unknown error",
            };
          })
        : { total: 0, sent: 0, failed: 0, removed: 0, skipped: true };

    // 배치 성공 로그
    if (logId) {
      await BatchLogger.logSuccess(logId, {
        steamDataFetched: updateResult.success === true,
        steamItemsCount: updateResult.compare_target_items || 0,
        crawledCount: crawlResult.crawled || 0,
        crawlTotal: crawlResult.total || 0,
        results: {
          update: updateResult,
          crawl: crawlResult,
          translate: translateResult,
          indexnow: indexNowResult,
          push: pushResult,
        },
      });
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results: {
        update: updateResult,
        crawl: crawlResult,
        translate: translateResult,
        indexnow: indexNowResult,
        push: pushResult,
      },
    });
  } catch (error) {
    console.error("Batch process failed:", error);

    // 배치 실패 로그
    if (logId) {
      await BatchLogger.logFailure(
        logId,
        error instanceof Error ? error.message : "Unknown error",
        {
          steamDataFetched: false,
          steamItemsCount: 0, // 실패시 번역 수는 0
          stack: error instanceof Error ? error.stack : undefined,
        }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// Vercel Cron은 GET 요청을 보내므로 GET에서도 배치 실행
export async function GET(request: Request) {
  return runBatch(request);
}

export async function POST(request: Request) {
  return runBatch(request);
}
