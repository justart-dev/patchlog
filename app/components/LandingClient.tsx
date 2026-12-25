"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";

type TextSegment =
  | { type: "text"; text: string }
  | { type: "skill"; name: string; keybind?: string }
  | { type: "value"; text: string }
  | { type: "direction"; word: "증가" | "감소" };

type HeroPatchSample = {
  id: string;
  shortName: string;
  koName: string;
  role: string;
  watermark: string;
  stageBg: string;
  image: string;
  imageAlt: string;
  patchLabel: string;
  kstDate: string;
  utcDate: string;
  translatedIntro: string;
  translatedBullets: TextSegment[][];
  rawEnglish: {
    header: string;
    intro: string;
    lines: string[];
  };
};

const HERO_SAMPLES: HeroPatchSample[] = [
  {
    id: "jeff",
    shortName: "제프",
    koName: "제프 더 랜드 샤크",
    role: "스트래티지스트",
    watermark: "JEFF",
    stageBg: "#10354D",
    image: "/images/jeff.webp",
    imageAlt: "제프 더 랜드 샤크 일러스트",
    patchLabel: "버전 20260911 밸런스 패치",
    kstDate: "2026. 09. 10 16:33 (KST)",
    utcDate: "2026/09/10 07:33 UTC",
    translatedIntro:
      "제프 등장! 더욱 풍성한 물보라와 훨씬 깊어진 치유의 장을 선보입니다.",
    translatedBullets: [
      [
        { type: "skill", name: "샘솟는 생명", keybind: "좌클릭" },
        { type: "text", text: "의 치유량이 " },
        { type: "value", text: "130/s → 140/s" },
        { type: "text", text: "로 " },
        { type: "direction", word: "증가" },
        { type: "text", text: "합니다." },
      ],
      [
        { type: "skill", name: "스파이럴 워터", keybind: "우클릭" },
        { type: "text", text: "의 투사체 속도가 " },
        { type: "value", text: "100m/s → 150m/s" },
        { type: "text", text: "로 " },
        { type: "direction", word: "증가" },
        { type: "text", text: "하고 투사체 피해가 " },
        { type: "value", text: "25 → 30" },
        { type: "text", text: "으로 " },
        { type: "direction", word: "증가" },
        { type: "text", text: "합니다." },
      ],
      [
        { type: "skill", name: "제프 등장!", keybind: "Q" },
        { type: "text", text: " 사용 후 치유 영역의 치유량이 " },
        { type: "value", text: "100/s → 130/s" },
        { type: "text", text: "로 " },
        { type: "direction", word: "증가" },
        { type: "text", text: "합니다." },
      ],
    ],
    rawEnglish: {
      header: "Jeff the Land Shark",
      intro:
        "It's Jeff! And he's bringing meatier splashes and a much deeper healing pool to dive into.",
      lines: [
        "Increase Joyful Splash healing amount from 130/s to 140/s.",
        "Increase Aqua Burst projectile speed from 100m/s to 150m/s and increase projectile damage from 25 to 30.",
        "After casting It's Jeff! (Ultimate Ability), increase the healing pool's provided healing amount from 100/s to 130/s.",
      ],
    },
  },
  {
    id: "ironman",
    shortName: "아이언맨",
    koName: "아이언맨",
    role: "듀얼리스트",
    watermark: "STARK",
    stageBg: "#8B1427",
    image: "/images/ironman.webp",
    imageAlt: "아이언맨 일러스트",
    patchLabel: "버전 20261009 밸런스 패치",
    kstDate: "2026. 10. 08 18:50 (KST)",
    utcDate: "2026/10/08 09:50 UTC",
    translatedIntro:
      "토니가 대규모 소프트웨어 업데이트를 진행해 미사일 폭격에 자동 추적 기능을 추가합니다!",
    translatedBullets: [
      [
        { type: "text", text: "신규 작동 방식: " },
        { type: "skill", name: "미사일 폭격", keybind: "F" },
        { type: "text", text: "으로 발사한 미사일이 발사 후 주변 적을 자동으로 추적합니다. 단발 피해량을 " },
        { type: "value", text: "20 → 10" },
        { type: "text", text: "으로 " },
        { type: "direction", word: "감소" },
        { type: "text", text: "시킵니다. 투사체 속도를 " },
        { type: "value", text: "15m/s → 60m/s" },
        { type: "text", text: "로 " },
        { type: "direction", word: "증가" },
        { type: "text", text: "시킵니다." },
      ],
      [
        { type: "text", text: "신규 작동 방식: " },
        { type: "skill", name: "아머 오버드라이브", keybind: "E" },
        { type: "text", text: " 중 " },
        { type: "skill", name: "미사일 폭격", keybind: "F" },
        { type: "text", text: "으로 발사한 미사일이 전방의 적을 자동으로 추적합니다. 단발 피해량을 " },
        { type: "value", text: "15 → 10" },
        { type: "text", text: "으로 " },
        { type: "direction", word: "감소" },
        { type: "text", text: "시킵니다." },
      ],
      [
        { type: "text", text: "토르와 팀업을 선택했을 때, " },
        { type: "skill", name: "유니 빔", keybind: "우클릭" },
        { type: "text", text: "의 외곽 고리 피해량을 " },
        { type: "value", text: "70/s → 80/s" },
        { type: "text", text: "로 " },
        { type: "direction", word: "증가" },
        { type: "text", text: "시킵니다. 강화 상태에서는 " },
        { type: "value", text: "85/s → 90/s" },
        { type: "text", text: "로 " },
        { type: "direction", word: "증가" },
        { type: "text", text: "시킵니다." },
      ],
    ],
    rawEnglish: {
      header: "Iron Man",
      intro:
        "Tony is rolling out a massive software update, bringing auto-tracking capabilities to his missile barrages!",
      lines: [
        "New Mechanic: Missiles launched by Micro-Missile Barrage will automatically track nearby enemies upon release; reduce single-shot damage from 20 to 10. Increase projectile speed from 15m/s to 60m/s.",
        "New Mechanic: Missiles fired via Micro-Missile Barrage during Armor Overdrive will automatically track enemies in front of you upon release; reduce single-shot damage from 15 to 10.",
        "When selecting the Team-Up with Thor, increase Unibeam outer ring damage from 70/s to 80/s. Increase Thunder Overdrive enhanced Unibeam outer ring damage from 85/s to 90/s.",
      ],
    },
  },
];

const EDITORIAL_PILLARS = [
  {
    title: "Steam · 공식 공지 자동 감지",
    body: "12시간마다 스팀과 마블 라이벌즈 공식 피드를 확인해 패치노트, 밸런스 조정, 개발자 비전을 빠짐없이 가져옵니다. 원문 이미지 설명까지 누락 없이 함께 정리합니다.",
  },
  {
    title: "게임 용어 사전 기반 번역과 재검수",
    body: "영웅 이름, 스킬명, 단축키, 한국시간(KST)을 인게임 기준으로 맞춥니다. 번역 후 영문 문장이 그대로 남아 있으면 자동으로 감지해 다시 검수합니다.",
  },
  {
    title: "수치 변화 강조 후 바로 공개",
    body: "버프는 파란색, 너프는 빨간색으로 구분하고 스킬 이름에 밑줄을 입혀 점검이 끝나기 전에도 핵심 변경점만 빠르게 훑어볼 수 있게 올립니다.",
  },
];

const ARCHITECTURE_STAGES = [
  {
    step: "01",
    role: "Cron Trigger",
    title: "배치 수집 파이프라인",
    body: "UTC 09:00·21:00 스케줄러가 배치 엔드포인트를 호출해 Steam News API에서 신규 패치와 공지를 탐지합니다.",
    highlight: false,
  },
  {
    step: "02",
    role: "Crawl & Store",
    title: "원문 파싱 · DB 적재",
    body: "공식 본문 HTML과 이미지 설명을 파싱·정규화해 중복 없이 데이터베이스에 적재합니다.",
    highlight: false,
  },
  {
    step: "03",
    role: "LLM Pipeline",
    title: "GPT-6 Luna 번역 · 재검증",
    body: "용어 사전을 주입해 번역하고, UTC→KST 변환 후 영문 잔류가 감지되면 자동으로 재번역 파이프라인을 돌립니다.",
    highlight: true,
  },
  {
    step: "04",
    role: "Render Layer",
    title: "스킬 매핑 · 하이라이트",
    body: "증가·감소 어간 강조와 DB 스킬 단축키 밑줄을 주입해 읽기 쉽게 렌더링합니다.",
    highlight: false,
  },
  {
    step: "05",
    role: "Cache & Indexing",
    title: "캐시 갱신 · 즉시 전파",
    body: "번역 완료 직후 페이지 캐시를 즉시 갱신하고 IndexNow API로 검색엔진에 새 URL을 전파합니다.",
    highlight: false,
  },
];

function renderDirectionHighlight(word: "증가" | "감소") {
  const isIncrease = word === "증가";
  return (
    <span
      className={
        isIncrease
          ? "inline px-0.5 font-bold text-[#1d4ed8] dark:text-[#60a5fa] [background:linear-gradient(180deg,transparent_38%,rgba(219,234,254,0.82)_38%)] dark:[background:linear-gradient(180deg,transparent_38%,rgba(37,99,235,0.28)_38%)]"
          : "inline px-0.5 font-bold text-[#b91c1c] dark:text-[#fb7185] [background:linear-gradient(180deg,transparent_38%,rgba(254,242,242,0.9)_38%)] dark:[background:linear-gradient(180deg,transparent_38%,rgba(225,29,56,0.28)_38%)]"
      }
    >
      {word}
    </span>
  );
}

const HERO_VISUAL =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2767030/a42d038cf0add8028021781bd18c3a7452220236/ss_a42d038cf0add8028021781bd18c3a7452220236.1920x1080.jpg?t=1792140776";

const CTA_IMAGE =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2767030/page_bg_raw.jpg?t=1792140776";

export default function LandingClient() {
  const [selectedHeroId, setSelectedHeroId] = useState(HERO_SAMPLES[0].id);
  const [viewMode, setViewMode] = useState<"raw" | "patchlog">("raw");
  const [hasTriedPatchlog, setHasTriedPatchlog] = useState(false);

  const activeHero =
    HERO_SAMPLES.find((hero) => hero.id === selectedHeroId) ?? HERO_SAMPLES[0];

  return (
    <>
      {/* FULL-BLEED OPENING STAGE */}
      <section className="relative isolate flex min-h-[88dvh] lg:min-h-[92dvh] w-full items-end overflow-hidden bg-[#090b10]">
        <Image
          src={HERO_VISUAL}
          alt="마블 라이벌즈 전투 장면"
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090b10] via-[#090b10]/55 to-[#090b10]/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#090b10]/85 via-[#090b10]/30 to-transparent"
        />

        <div className="relative z-10 mx-auto w-full max-w-[1200px] px-6 sm:px-10 pt-28 pb-16 sm:pb-24">
          <div className="max-w-3xl">
            <h1 className="text-[clamp(2.5rem,6.2vw,5.25rem)] font-black leading-[1.03] tracking-[-0.03em] text-white break-keep">
              마블 라이벌즈 패치,
              <br />
              핵심만 바로 읽다
            </h1>

            <p className="mt-6 max-w-[52ch] type-body text-white/85 break-keep">
              영문 패치노트를 게임 용어 그대로 한국어로 번역하고, 버프와 너프 수치 변화까지 한눈에 정리합니다.
            </p>

            <div className="mt-9">
              <Link
                href="/patch"
                prefetch={false}
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-sm bg-[var(--accent)] px-7 py-3.5 type-sm font-bold text-white transition-[transform] duration-150 active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-bottom scale-y-0 bg-[var(--accent-hover)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
                />
                <span className="relative z-10">최신 패치노트 보기</span>
                <svg
                  className="relative z-10 h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: EDITORIAL BROADSHEET SPREAD */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] py-20 sm:py-28">
        <div className="mx-auto max-w-[1200px] px-6 sm:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Sticky Editorial Anchor */}
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <h2 className="type-heading font-black text-[var(--text-primary)] break-keep">
              기다릴 필요 없이,
              <br />
              매 패치마다 자동으로
            </h2>
            <p className="mt-4 max-w-[44ch] type-body text-[var(--text-secondary)] break-keep">
              공식 패치노트가 올라올 때마다 원문을 찾아 번역기를 돌리지 않아도 되도록 수집부터 용어 검수, 게시까지 전 과정을 자동화해 운영합니다.
            </p>

            <div className="mt-10 pt-8 border-t border-[var(--border-hairline)] grid grid-cols-2 divide-x divide-[var(--border-hairline)]">
              <div className="pr-6">
                <p className="type-heading font-black tabular-nums text-[var(--text-primary)]">
                  12시간
                </p>
                <p className="mt-1.5 type-sm text-[var(--text-muted)]">
                  공식 피드 자동 추적 주기
                </p>
              </div>
              <div className="pl-6">
                <p className="type-heading font-black tabular-nums text-[var(--text-primary)]">
                  560+
                </p>
                <p className="mt-1.5 type-sm text-[var(--text-muted)]">
                  DB 스킬 · 단축키 용어 매핑
                </p>
              </div>
            </div>
          </div>

          {/* Right Open Hairline Broadsheet Ledger */}
          <div className="lg:col-span-7 border-y border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
            {EDITORIAL_PILLARS.map((pillar) => (
              <div
                key={pillar.title}
                className="group relative py-8 sm:py-10 px-4 -mx-4 sm:px-5 sm:-mx-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-8 items-start rounded-sm transition-colors duration-150 hover:bg-[var(--bg-surface)]"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-0 top-8 bottom-8 w-[2px] scale-y-0 bg-[var(--accent)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
                />
                <h3 className="sm:col-span-5 type-body font-extrabold text-[var(--text-primary)] break-keep">
                  {pillar.title}
                </h3>
                <p className="sm:col-span-7 type-body text-[var(--text-secondary)] break-keep">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: DEDICATED REAL SERVICE ARCHITECTURE (ENGINEERING SCHEMATIC) */}
      <section
        id="process"
        className="border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-20 sm:py-28"
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
          <div className="pb-10">
            <div className="max-w-2xl">
              <h2 className="type-heading font-black text-[var(--text-primary)] break-keep">
                실제 서비스 아키텍처
              </h2>
              <p className="mt-3 max-w-[58ch] type-body text-[var(--text-secondary)] break-keep">
                Cron 배치 수집부터 <strong className="font-bold text-[var(--text-primary)]">GPT-6 Luna</strong> 번역·재검증, DB 스킬 맵 동기화, 캐시 갱신과 검색엔진 전파까지 실제 프로덕션 파이프라인 구성입니다.
              </p>
            </div>
          </div>

          {/* 5-Stage Connected Engineering Schematic */}
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 border border-[var(--border-hairline)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 lg:divide-x divide-[var(--border-hairline)] rounded-sm overflow-hidden">
            {ARCHITECTURE_STAGES.map((stage, index) => (
              <li
                key={stage.step}
                className={`group relative flex flex-col p-6 transition-colors duration-150 hover:bg-[var(--bg-canvas)] ${
                  stage.highlight
                    ? "z-10 shadow-[inset_0_0_0_1px_var(--accent)]"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[var(--border-hairline)]">
                  <span
                    className={`type-sm font-bold tabular-nums tracking-tight ${
                      stage.highlight ? "text-[var(--accent)]" : "text-[var(--text-muted)]"
                    }`}
                  >
                    {stage.step} · {stage.role}
                  </span>
                  {index < ARCHITECTURE_STAGES.length - 1 ? (
                    <svg
                      className="hidden lg:block h-3.5 w-3.5 text-[var(--border-strong)] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  ) : null}
                </div>

                <h3 className="type-body font-extrabold text-[var(--text-primary)] break-keep">
                  {stage.title}
                </h3>
                <p className="mt-2.5 type-sm text-[var(--text-secondary)] leading-relaxed break-keep">
                  {stage.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* SECTION 3: INTERACTIVE HERO PATCH SHEET (ACTUAL PATCH DETAIL RENDERING) */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[var(--border-hairline)] rounded-sm overflow-hidden">
            {/* Left: Compact Card Container with Full-Presence Character Cutout */}
            <div
              className="relative isolate lg:col-span-4 flex flex-col justify-between overflow-hidden px-6 pt-6 pb-5 sm:px-7 min-h-[340px] sm:min-h-[380px] lg:min-h-[450px] transition-[background-color] duration-300"
              style={{ backgroundColor: activeHero.stageBg }}
            >
              {/* Art-directed radial studio lighting behind character */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-0 [background:radial-gradient(circle_at_50%_46%,rgba(255,255,255,0.18)_0%,rgba(255,255,255,0.03)_48%,rgba(0,0,0,0.34)_100%)]"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none select-none absolute -top-3 left-3 text-[clamp(4.75rem,8.5vw,7rem)] font-black leading-none tracking-[-0.06em] text-white/[0.12] z-0"
              >
                {activeHero.watermark}
              </span>

              <div className="relative z-20 flex items-baseline justify-between gap-3 text-white">
                <p className="type-body font-black tracking-tight">{activeHero.koName}</p>
                <p className="type-sm font-semibold text-white/75">{activeHero.role}</p>
              </div>

              <div className="relative z-10 my-2 flex flex-1 items-center justify-center">
                <div className="relative h-[260px] sm:h-[300px] lg:h-[320px] w-full">
                  <Image
                    key={activeHero.id}
                    src={activeHero.image}
                    alt={activeHero.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 360px, 300px"
                    className="object-contain object-bottom drop-shadow-[0_24px_30px_rgba(0,0,0,0.48)] transition-opacity duration-200"
                  />
                </div>
              </div>

              <div className="relative z-20 flex items-center justify-between gap-3 pt-3.5 border-t border-white/15">
                <span className="type-sm font-semibold text-white/80">영웅 예시</span>
                <div
                  role="tablist"
                  aria-label="영웅 예시 선택"
                  className="inline-flex rounded-sm bg-black/30 p-1 backdrop-blur-sm"
                >
                  {HERO_SAMPLES.map((hero) => {
                    const selected = hero.id === activeHero.id;
                    return (
                      <button
                        key={hero.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setSelectedHeroId(hero.id)}
                        className={`px-3 py-1 rounded-[3px] type-sm font-bold transition-[background-color,color] duration-150 ${
                          selected
                            ? "bg-white text-[#111318] shadow-sm"
                            : "text-white/80 hover:text-white"
                        }`}
                      >
                        {hero.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right: Authentic Patch Note Reader matching actual /patch/[id] output */}
            <div className="lg:col-span-8 flex flex-col justify-between bg-[var(--bg-surface)] px-6 py-8 sm:px-10 sm:py-10 lg:px-12">
              <div>
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-[var(--border-hairline)]">
                  <h2 className="type-heading font-black text-[var(--text-primary)] break-keep">
                    패치노트를 읽는 방식이
                    <br />
                    달라집니다
                  </h2>

                  {/* Connected Mode Switch: Raw English (left, default) -> Patchlog (right) */}
                  <div
                    role="tablist"
                    aria-label="보기 방식 전환"
                    className="inline-flex self-start sm:self-end rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 gap-1 shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === "raw"}
                      onClick={() => setViewMode("raw")}
                      className={`px-3.5 py-1.5 rounded-[3px] border type-sm font-bold transition-[background-color,color,border-color] duration-150 ${
                        viewMode === "raw"
                          ? "border-transparent bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                          : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      영문 원문
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === "patchlog"}
                      onClick={() => {
                        setViewMode("patchlog");
                        setHasTriedPatchlog(true);
                      }}
                      className={`relative px-3.5 py-1.5 rounded-[3px] border type-sm font-bold transition-[background-color,color,border-color] duration-150 ${
                        viewMode === "patchlog"
                          ? "border-transparent bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                          : !hasTriedPatchlog
                            ? "border-[var(--accent)] text-[var(--accent)] hover:bg-[var(--accent-surface)] patchlog-tab-cue"
                            : "border-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      패치로그
                    </button>
                  </div>
                </div>

                {/* Live Document Canvas: stacked in same CSS grid cell so height never jumps */}
                <div className="pt-7 grid min-h-[340px]">
                  {/* Raw English Layer */}
                  <div
                    aria-hidden={viewMode !== "raw"}
                    className={`col-start-1 row-start-1 transition-opacity duration-150 ${
                      viewMode === "raw"
                        ? "opacity-100 pointer-events-auto"
                        : "opacity-0 pointer-events-none select-none"
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                      <h3 className="type-body font-extrabold text-[var(--text-primary)]">
                        {activeHero.rawEnglish.header}
                      </h3>
                      <span className="type-sm tabular-nums text-[var(--text-muted)]">
                        {activeHero.utcDate}
                      </span>
                    </div>

                    <div className="border-t border-[var(--border-hairline)] pt-5 space-y-4">
                      <p className="type-body text-[var(--text-secondary)] max-w-[62ch]">
                        {activeHero.rawEnglish.intro}
                      </p>
                      <ul className="list-disc pl-5 space-y-3">
                        {activeHero.rawEnglish.lines.map((line) => (
                          <li key={line} className="type-body text-[var(--text-muted)] max-w-[62ch]">
                            {line}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Patchlog Translated Layer */}
                  <div
                    aria-hidden={viewMode !== "patchlog"}
                    className={`col-start-1 row-start-1 transition-opacity duration-150 ${
                      viewMode === "patchlog"
                        ? "opacity-100 pointer-events-auto"
                        : "opacity-0 pointer-events-none select-none"
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                      <h3 className="type-body font-extrabold text-[var(--text-primary)]">
                        {activeHero.koName} · {activeHero.patchLabel}
                      </h3>
                      <span className="type-sm tabular-nums text-[var(--text-muted)]">
                        {activeHero.kstDate}
                      </span>
                    </div>

                    <div className="border-t border-[var(--border-hairline)] pt-5 space-y-4">
                      <p className="type-body text-[var(--text-secondary)] max-w-[62ch] break-keep">
                        {activeHero.translatedIntro}
                      </p>
                      <ul className="list-disc pl-5 space-y-3.5">
                        {activeHero.translatedBullets.map((segments, bulletIndex) => (
                          <li
                            key={bulletIndex}
                            className="type-body text-[var(--text-secondary)] max-w-[62ch] break-keep"
                          >
                            {segments.map((segment, segIndex) => {
                              if (segment.type === "skill") {
                                return (
                                  <span key={segIndex} className="text-[var(--text-primary)] font-medium">
                                    <u className="underline decoration-1 underline-offset-4">
                                      {segment.name}
                                    </u>
                                    {segment.keybind ? `(${segment.keybind})` : null}
                                  </span>
                                );
                              }
                              if (segment.type === "value") {
                                return (
                                  <strong
                                    key={segIndex}
                                    className="font-extrabold tabular-nums text-[var(--text-primary)]"
                                  >
                                    {segment.text}
                                  </strong>
                                );
                              }
                              if (segment.type === "direction") {
                                return (
                                  <span key={segIndex}>
                                    {renderDirectionHighlight(segment.word)}
                                  </span>
                                );
                              }
                              return <span key={segIndex}>{segment.text}</span>;
                            })}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CLOSING FULL-BLEED STAGE */}
      <section className="relative isolate overflow-hidden bg-[#090b10] py-24 sm:py-32">
        <Image
          src={CTA_IMAGE}
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#090b10] via-[#090b10]/70 to-[#090b10]/55"
        />

        <div className="relative z-10 mx-auto max-w-[1200px] px-6 sm:px-10">
          <div className="max-w-2xl">
            <h2 className="text-[clamp(2rem,4.4vw,3.5rem)] font-black leading-[1.08] tracking-[-0.025em] text-white break-keep">
              다음 랭크 전에
              <br />
              변경점부터 확인하세요
            </h2>
            <p className="mt-5 max-w-[52ch] type-body text-white/80 break-keep">
              영웅 밸런스 조정부터 시즌 업데이트와 티어 변화까지, 게임에 들어가기 전 필요한 정보만 빠르게 확인할 수 있습니다.
            </p>
            <div className="mt-9">
              <Link
                href="/patch"
                prefetch={false}
                className="group relative inline-flex items-center gap-3 overflow-hidden rounded-sm bg-white px-7 py-3.5 type-sm font-bold text-[#111318] transition-[color,transform] duration-200 hover:text-white active:scale-[0.98]"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 origin-bottom scale-y-0 bg-[var(--accent)] transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-y-100"
                />
                <span className="relative z-10">패치노트 보러 가기</span>
                <svg
                  className="relative z-10 h-4 w-4 transition-transform duration-150 group-hover:translate-x-1"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
