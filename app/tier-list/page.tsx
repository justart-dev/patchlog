import type { Metadata } from "next";
import { buildCanonicalUrl, DYNAMIC_OG_IMAGE_SIZE } from "@/lib/site";
import { TIER_SOURCE_URL } from "@/lib/tier-list";
import { getTierList } from "@/lib/tier-list-source";
import { TierListStructuredData } from "../components/StructuredData";
import TierList from "./TierList";

export const revalidate = 43200;

export const metadata: Metadata = {
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  alternates: {
    canonical: buildCanonicalUrl("/tier-list"),
  },
  title: "마블 라이벌즈 티어 리스트 - 영웅 순위",
  description:
    "마블 라이벌즈 승률·픽률 기반 티어 리스트. 역할별로 지금 메타의 주력 픽을 확인하고, 영웅을 선택해 역대 밸런스 패치 이력까지 볼 수 있습니다.",
  keywords: [
    "마블 라이벌즈 티어",
    "마블 라이벌즈 티어 리스트",
    "Marvel Rivals tier list",
    "마블 라이벌즈 승률",
    "영웅 픽률",
    "뱅가드 티어",
    "듀얼리스트 티어",
    "스트래티지스트 티어",
    "메타 티어",
  ],
  openGraph: {
    title: "마블 라이벌즈 티어 리스트 - 영웅 순위",
    description:
      "승률과 픽률로 정리한 마블 라이벌즈 전 영웅 티어 리스트. 역할별로 지금 메타의 주력 픽을 확인하세요.",
    url: buildCanonicalUrl("/tier-list"),
    type: "website",
    images: [
      {
        url: buildCanonicalUrl("/api/og?type=tier"),
        ...DYNAMIC_OG_IMAGE_SIZE,
        alt: "마블 라이벌즈 티어 리스트 - 패치로그",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "마블 라이벌즈 티어 리스트 - 영웅 순위",
    description:
      "승률과 픽률로 정리한 마블 라이벌즈 전 영웅 티어 리스트. 역할별로 지금 메타의 주력 픽을 확인하세요.",
    images: [buildCanonicalUrl("/api/og?type=tier")],
  },
};

export default async function TierListPage() {
  const { tiers, updatedAt } = await getTierList();
  const totalHeroes = tiers.reduce((sum, tier) => sum + tier.heroes.length, 0);

  return (
    <>
      <TierListStructuredData tiers={tiers} updatedAt={updatedAt} />
      <div className="pt-24 pb-20">
      <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
        <header className="pb-8 mb-8 border-b border-[var(--border-hairline)] flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-4xl sm:text-6xl font-black tracking-tighter leading-none text-[var(--text-primary)]">
              MARVEL RIVALS
              <br />
              <span className="text-[var(--text-muted)]">HEROES &amp; TIER LIST</span>
            </h1>
            <p className="mt-4 max-w-[56ch] type-body text-[var(--text-secondary)] break-keep">
              승률과 픽률로 정리한 영웅 순위입니다. 역할별로 지금 메타의 주력 픽을 확인하고, 영웅을 선택해 역대 밸런스 패치 이력까지 볼 수 있습니다.
            </p>
          </div>
          <p className="type-sm font-semibold tabular-nums text-[var(--text-muted)] shrink-0">
            총 <span className="text-[var(--text-primary)]">{totalHeroes}명</span> · 기준일{" "}
            <span className="text-[var(--text-primary)]">{updatedAt.replace(/-/g, ".")}</span>
          </p>
        </header>

        <TierList tiers={tiers} />

        <div className="mt-8 flex justify-end">
          <p className="type-sm text-[var(--text-muted)]">
            데이터 출처:{" "}
            <a
              href={TIER_SOURCE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-[var(--accent)] underline-offset-4 hover:underline"
            >
              MetaBot.GG
            </a>
          </p>
        </div>
      </div>
    </div>
    </>
  );
}
