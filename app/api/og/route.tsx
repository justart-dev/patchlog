import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { getHeroProfile } from "@/lib/hero-patches";
import { ROLE_LABELS } from "@/lib/tier-list";

export const runtime = "nodejs";

const WIDTH = 1200;
const HEIGHT = 630;

let cachedBold: Buffer | null = null;
let cachedMedium: Buffer | null = null;

function loadFonts() {
  if (!cachedBold) {
    cachedBold = fs.readFileSync(
      path.join(process.cwd(), "app/api/og/fonts/Pretendard-Bold.subset.woff")
    );
  }
  if (!cachedMedium) {
    cachedMedium = fs.readFileSync(
      path.join(process.cwd(), "app/api/og/fonts/Pretendard-Medium.subset.woff")
    );
  }
  return [
    {
      name: "Pretendard",
      data: cachedBold,
      weight: 700 as const,
      style: "normal" as const,
    },
    {
      name: "Pretendard",
      data: cachedMedium,
      weight: 500 as const,
      style: "normal" as const,
    },
  ];
}

const TIER_COLORS: Record<string, string> = {
  S: "#f43f5e",
  A: "#f59e0b",
  B: "#38bdf8",
  C: "#a3a3a3",
  D: "#71717a",
  F: "#52525b",
};

function sanitizeText(raw: string | null, fallback: string, maxLen: number): string {
  const cleaned = (raw || "").replace(/[\r\n\t]+/g, " ").trim();
  if (!cleaned) return fallback;
  return cleaned.length > maxLen ? `${cleaned.slice(0, maxLen - 1)}…` : cleaned;
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const type = sp.get("type") || "patch";
  const fonts = loadFonts();

  let badge = "PATCH NOTES";
  let content: React.ReactNode;

  if (type === "hero") {
    badge = "HERO HISTORY";
    const slug = (sp.get("slug") || "").trim().toLowerCase();
    const profile = getHeroProfile(slug);
    const koName = profile?.koName || sanitizeText(sp.get("name"), "영웅 히스토리", 24);
    const enName = profile?.name || sanitizeText(sp.get("en"), "Marvel Rivals", 32);
    const roleLabel = profile?.role ? ROLE_LABELS[profile.role] : "";
    const tierId = sanitizeText(sp.get("tier"), "", 2).toUpperCase();
    const winRate = sanitizeText(sp.get("win"), "", 8);
    const pickRate = sanitizeText(sp.get("pick"), "", 8);
    const tierColor = TIER_COLORS[tierId] || "#f43f5e";

    content = (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          flex: 1,
          padding: "46px 0 28px",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                fontSize: "68px",
                fontWeight: 700,
                color: "#f4f5f8",
                letterSpacing: "-0.03em",
                lineHeight: 1.08,
              }}
            >
              {koName}
            </div>
            {roleLabel ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 18px",
                  borderRadius: "4px",
                  border: "1px solid #394359",
                  backgroundColor: "#171c28",
                  color: "#c8cdd9",
                  fontSize: "22px",
                  fontWeight: 500,
                }}
              >
                {roleLabel}
              </div>
            ) : null}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              fontWeight: 500,
              color: "#98a0b3",
            }}
          >
            {`${enName} · 역대 밸런스 패치 히스토리`}
          </div>
        </div>

        {tierId && winRate && pickRate ? (
          <div
            style={{
              display: "flex",
              gap: "20px",
              marginTop: "24px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "22px 26px",
                backgroundColor: "#121620",
                border: "1px solid #232a3a",
                borderRadius: "4px",
              }}
            >
              <div style={{ fontSize: "18px", color: "#98a0b3", fontWeight: 500 }}>
                현재 티어
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: "8px",
                  fontSize: "44px",
                  fontWeight: 700,
                  color: tierColor,
                  lineHeight: 1.05,
                }}
              >
                {`${tierId} 티어`}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "22px 26px",
                backgroundColor: "#121620",
                border: "1px solid #232a3a",
                borderRadius: "4px",
              }}
            >
              <div style={{ fontSize: "18px", color: "#98a0b3", fontWeight: 500 }}>
                승률
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: "8px",
                  fontSize: "44px",
                  fontWeight: 700,
                  color: "#60a5fa",
                  lineHeight: 1.05,
                }}
              >
                {`${winRate}%`}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                padding: "22px 26px",
                backgroundColor: "#121620",
                border: "1px solid #232a3a",
                borderRadius: "4px",
              }}
            >
              <div style={{ fontSize: "18px", color: "#98a0b3", fontWeight: 500 }}>
                픽률
              </div>
              <div
                style={{
                  display: "flex",
                  marginTop: "8px",
                  fontSize: "44px",
                  fontWeight: 700,
                  color: "#f4f5f8",
                  lineHeight: 1.05,
                }}
              >
                {`${pickRate}%`}
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              padding: "22px 28px",
              backgroundColor: "#121620",
              border: "1px solid #232a3a",
              borderRadius: "4px",
              fontSize: "24px",
              color: "#c8cdd9",
              fontWeight: 500,
            }}
          >
            마블 라이벌즈 밸런스 조정 및 패치 변경 기록을 한눈에 확인하세요.
          </div>
        )}
      </div>
    );
  } else if (type === "tier") {
    badge = "TIER LIST";
    const date = sanitizeText(sp.get("date"), "", 16);
    const count = sanitizeText(sp.get("count"), "44", 6);

    content = (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          flex: 1,
          gap: "24px",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          <div
            style={{
              fontSize: "62px",
              fontWeight: 700,
              color: "#f4f5f8",
              letterSpacing: "-0.03em",
              lineHeight: 1.06,
            }}
          >
            마블 라이벌즈 티어 리스트
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              fontWeight: 500,
              color: "#98a0b3",
              marginTop: "6px",
            }}
          >
            {`승률 · 픽률 기준 전 영웅 ${count}명 순위 및 패치 히스토리${date ? ` (${date})` : ""}`}
          </div>
        </div>

        <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
          {(["S", "A", "B", "C", "D", "F"] as const).map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "82px",
                height: "56px",
                borderRadius: "4px",
                backgroundColor: "#121620",
                border: "1px solid #232a3a",
                borderLeft: `4px solid ${TIER_COLORS[t]}`,
                color: TIER_COLORS[t],
                fontSize: "28px",
                fontWeight: 700,
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    );
  } else {
    badge = "PATCH NOTES";
    const title = sanitizeText(
      sp.get("title"),
      "마블 라이벌즈 최신 한글 패치노트",
      68
    );
    const date = sanitizeText(sp.get("date"), "", 24);
    const titleSize = title.length > 34 ? "46px" : title.length > 22 ? "54px" : "60px";

    content = (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          flex: 1,
          gap: "22px",
        }}
      >
        {date ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "22px",
              fontWeight: 700,
              color: "#f43f5e",
            }}
          >
            <span>{date}</span>
          </div>
        ) : null}

        <div
          style={{
            fontSize: titleSize,
            fontWeight: 700,
            color: "#f4f5f8",
            letterSpacing: "-0.03em",
            lineHeight: 1.2,
          }}
        >
          {title}
        </div>

        <div
          style={{
            width: "72px",
            height: "4px",
            backgroundColor: "#e11d38",
          }}
        />

        <div
          style={{
            fontSize: "24px",
            fontWeight: 500,
            color: "#98a0b3",
          }}
        >
          인게임 스킬명 · 단축키 번역 및 버프/너프 수치 변화 정리
        </div>
      </div>
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b0d12",
          padding: "56px 68px",
          fontFamily: "Pretendard",
          position: "relative",
        }}
      >
        {/* Subtle top crimson accent line */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "6px",
            backgroundColor: "#e11d38",
          }}
        />

        {/* Header Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: "24px",
            borderBottom: "1px solid #232a3a",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "10px",
                height: "30px",
                backgroundColor: "#e11d38",
                transform: "skewX(-12deg)",
              }}
            />
            <div
              style={{
                fontSize: "30px",
                fontWeight: 700,
                color: "#f4f5f8",
                letterSpacing: "-0.04em",
              }}
            >
              PATCHLOG
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "8px 16px",
              borderRadius: "4px",
              border: "1px solid #232a3a",
              backgroundColor: "#121620",
              color: "#c8cdd9",
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "0.14em",
            }}
          >
            {badge}
          </div>
        </div>

        {/* Center Body */}
        {content}

        {/* Footer Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: "22px",
            borderTop: "1px solid #232a3a",
            fontSize: "20px",
            fontWeight: 500,
            color: "#98a0b3",
          }}
        >
          <span>마블 라이벌즈 한글 패치 · 티어 아카이브</span>
          <span style={{ color: "#f4f5f8", fontWeight: 700 }}>patchlog.vercel.app</span>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      fonts,
      headers: {
        "Cache-Control":
          "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );
}
