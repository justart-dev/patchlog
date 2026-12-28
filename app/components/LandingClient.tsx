"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { HeroEnergyCanvas } from "./HeroEnergyCanvas";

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
        {
          type: "text",
          text: "으로 발사한 미사일이 발사 후 주변 적을 자동으로 추적합니다. 단발 피해량을 ",
        },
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
        {
          type: "text",
          text: "으로 발사한 미사일이 전방의 적을 자동으로 추적합니다. 단발 피해량을 ",
        },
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
    body: "매일 한국시간 06·18·20시마다 스팀과 마블 라이벌즈 공식 피드를 확인해 패치노트, 밸런스 조정, 개발자 비전을 빠짐없이 가져옵니다. 원문 이미지 설명까지 누락 없이 함께 정리합니다.",
  },
  {
    title: "게임 용어 사전 기반 번역과 재검수",
    body: "영웅 이름, 스킬명, 단축키, 한국시간(KST)을 인게임 기준으로 맞춥니다. 번역 후 영문 문장이 그대로 남아 있으면 자동으로 감지해 다시 검수합니다.",
  },
  {
    title: "수치 변화 강조 후 바로 공개",
    body: "버프는 파란색, 너프는 빨간색으로 구분하고 스킬 이름에 밑줄을 입혀 점검이 끝나기 전에도 핵심 변경점만 빠르게 훑어볼 수 있게 올립니다.",
  },
  {
    title: "주력 영웅 티어 · 패치 이력 한눈에",
    body: "티어표에서 승률과 픽률을 확인하고, 애용하는 영웅을 누르면 역대 밸런스 버프·너프 기록까지 시간순으로 모아볼 수 있습니다. 해당 패치 상세로도 바로 이어져 메타 흐름을 쉽게 파악합니다.",
  },
];

const ARCHITECTURE_STAGES = [
  {
    step: "01",
    role: "Trigger",
    title: "자동 수집",
    body: "UTC 09:00 · 11:00 · 21:00마다 Steam 피드에서 새 패치를 감지합니다.",
    highlight: false,
  },
  {
    step: "02",
    role: "Ingest",
    title: "원문 적재",
    body: "본문 HTML과 이미지 설명을 정리해 중복 없이 저장합니다.",
    highlight: false,
  },
  {
    step: "03",
    role: "LLM Translate",
    title: "번역 · 재검증",
    body: "용어 사전으로 번역하고 영문 잔류 시 자동 재번역합니다.",
    highlight: true,
  },
  {
    step: "04",
    role: "Render",
    title: "스킬 · 수치 강조",
    body: "DB 스킬 단축키 밑줄과 증가·감소 하이라이트를 입힙니다.",
    highlight: false,
  },
  {
    step: "05",
    role: "Publish",
    title: "즉시 공개",
    body: "페이지 캐시를 갱신하고 검색엔진에 바로 전파합니다.",
    highlight: false,
  },
];

const CTA_BG_IMAGE =
  "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2767030/page_bg_raw.jpg?t=1792140776";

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

const STARK_HUD_TICKS = Array.from({ length: 72 }, (_, i) => {
  const angle = (i * 5 * Math.PI) / 180;
  const isMajor = i % 6 === 0;
  const isCardinal = i % 18 === 0;
  const rInner = isCardinal ? 255 : isMajor ? 261 : 265;
  const rOuter = 272;
  return {
    x1: +(720 + Math.cos(angle) * rInner).toFixed(1),
    y1: +(305 + Math.sin(angle) * rInner).toFixed(1),
    x2: +(720 + Math.cos(angle) * rOuter).toFixed(1),
    y2: +(305 + Math.sin(angle) * rOuter).toFixed(1),
    isMajor,
    isCardinal,
  };
});

export default function LandingClient() {
  const [selectedHeroId, setSelectedHeroId] = useState(HERO_SAMPLES[0].id);
  const [viewMode, setViewMode] = useState<"patchlog" | "raw">("patchlog");

  const activeHero =
    HERO_SAMPLES.find((hero) => hero.id === selectedHeroId) ?? HERO_SAMPLES[0];

  return (
    <>
      {/* SECTION 1: FULL-BLEED LAYERED-DEPTH EDITORIAL POSTER HERO */}
      <section className="relative isolate flex min-h-svh w-full flex-col overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
        {/* Full-Bleed Backdrop Layer (bleeds edge-to-edge from y=0 behind borderless header) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hero-poster-grid hero-grid-anim z-0"
        />

        {/* Full-Bleed Stark J.A.R.V.I.S. HUD: Precision degree dial & Arc Reactor core frame */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1440 680"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none select-none absolute inset-0 h-full w-full text-[var(--text-primary)] z-0"
        >
          {/* Outer Stark HUD perimeter ring */}
          <circle
            cx="720"
            cy="305"
            r="345"
            stroke="currentColor"
            strokeOpacity="0.06"
            strokeWidth="1"
          />
          <circle
            cx="720"
            cy="305"
            r="272"
            stroke="currentColor"
            strokeOpacity="0.09"
            strokeWidth="1"
          />

          {/* Clockwise precision 72-tick Stark degree graduation dial */}
          <g className="hero-orbit-cw">
            {STARK_HUD_TICKS.map((tick, idx) => (
              <line
                key={idx}
                x1={tick.x1}
                y1={tick.y1}
                x2={tick.x2}
                y2={tick.y2}
                stroke={
                  tick.isCardinal
                    ? "#0ea5e9"
                    : tick.isMajor
                      ? "var(--accent)"
                      : "currentColor"
                }
                strokeOpacity={tick.isCardinal ? 0.65 : tick.isMajor ? 0.36 : 0.14}
                strokeWidth={tick.isCardinal ? 1.8 : tick.isMajor ? 1.2 : 0.8}
              />
            ))}
          </g>

          {/* Counter-clockwise dual-tone Stark telemetry arcs (Crimson + Arc Cyan) */}
          <g className="hero-orbit-ccw">
            <circle
              cx="720"
              cy="305"
              r="214"
              stroke="#0ea5e9"
              strokeOpacity="0.2"
              strokeWidth="1"
              strokeDasharray="4 8"
            />
            <path
              d="M 548 122 A 252 252 0 0 1 892 122"
              stroke="var(--accent)"
              strokeOpacity="0.54"
              strokeWidth="1.75"
            />
            <path
              d="M 936 436 A 252 252 0 0 1 504 436"
              stroke="#0ea5e9"
              strokeOpacity="0.45"
              strokeWidth="1.5"
            />
            <path
              d="M 956 238 A 252 252 0 0 1 956 372"
              stroke="#f59e0b"
              strokeOpacity="0.38"
              strokeWidth="1.5"
              strokeDasharray="18 8 4 8"
            />
            <path
              d="M 484 372 A 252 252 0 0 1 484 238"
              stroke="#0ea5e9"
              strokeOpacity="0.34"
              strokeWidth="1.5"
              strokeDasharray="24 10"
            />
          </g>

          {/* Fast inner Arc Reactor segmented lock ring */}
          <g className="hero-orbit-fast">
            <circle
              cx="720"
              cy="305"
              r="146"
              stroke="#0ea5e9"
              strokeOpacity="0.32"
              strokeWidth="1.25"
              strokeDasharray="26 18 8 18"
            />
            <circle cx="720" cy="159" r="2.6" fill="#38bdf8" fillOpacity="0.85" />
            <circle cx="846" cy="378" r="2.2" fill="var(--accent)" fillOpacity="0.75" />
            <circle cx="594" cy="378" r="2.2" fill="#f59e0b" fillOpacity="0.7" />
          </g>

          {/* Inverted Triangular Arc Reactor Geometric Echo behind chest */}
          <polygon
            points="642,248 798,248 720,384"
            stroke="#0ea5e9"
            strokeOpacity="0.16"
            strokeWidth="1"
          />

          {/* Flanking Stark Helmet Targeting Brackets */}
          <g stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.25" className="hero-hud-blink">
            <path d="M 398 242 L 382 258 L 382 352 L 398 368" />
            <path d="M 1042 242 L 1058 258 L 1058 352 L 1042 368" />
            <line x1="372" y1="278" x2="382" y2="278" stroke="#0ea5e9" strokeOpacity="0.55" />
            <line x1="372" y1="332" x2="382" y2="332" stroke="#0ea5e9" strokeOpacity="0.55" />
            <line x1="1058" y1="278" x2="1068" y2="278" stroke="#0ea5e9" strokeOpacity="0.55" />
            <line x1="1058" y1="332" x2="1068" y2="332" stroke="#0ea5e9" strokeOpacity="0.55" />
          </g>
        </svg>

        {/* Full-Bleed Real-Time Canvas Physics Layer: Ambient Energy Embers */}
        <HeroEnergyCanvas />

        {/* Expanded Poster Visual Stage */}
        <div
          data-hero-stage
          className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-4 pt-20 sm:px-8 sm:pt-24"
        >
          <div className="relative flex min-h-[420px] sm:min-h-[510px] lg:min-h-[580px] items-center justify-center">
            {/* Full-Bleed Horizon Axis Line + Stark HUD Telemetry Labels (always aligned to lettering gap & unclipped across viewports) */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute left-1/2 top-[44.5%] z-0 w-screen -translate-x-1/2"
            >
              <div className="h-px w-full bg-[var(--text-primary)] opacity-[0.11]" />
              <div className="mx-auto hidden xl:flex max-w-[1440px] items-center justify-between px-6 2xl:px-8 -mt-[22px]">
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-primary)] opacity-40">
                  ARC CORE · ONLINE
                </span>
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[var(--text-primary)] opacity-40">
                  MARK LXXXV · ACTIVE
                </span>
              </div>
            </div>
            {/* Back Plane (z-0): Edge-to-Edge Monumental Poster Lettering */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none relative z-0 flex w-full flex-col items-center text-center"
            >
              <span className="block text-[clamp(2.65rem,9.8vw,9.25rem)] font-black leading-[0.88] tracking-[-0.045em] hero-display-outline">
                MARVEL RIVALS
              </span>
              <span className="block text-[clamp(3.9rem,15vw,13.75rem)] font-black leading-[0.86] tracking-[-0.06em] text-[var(--text-primary)]">
                PATCHLOG
              </span>
            </div>

            {/* Middle Plane (z-10): Crisp Marvel Rivals Iron Man Cutout hovering with steady Arc Reactor & visor glow */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 top-2 sm:top-4 z-10 flex items-end justify-center hero-subject-anim">
              <div
                data-hero-ironman
                className="relative shrink-0 h-[380px] w-[380px] sm:h-[485px] sm:w-[485px] lg:h-[555px] lg:w-[555px] hero-float"
              >
                <Image
                  src="/images/ironman.webp"
                  alt="마블 라이벌즈 아이언맨"
                  fill
                  priority
                  sizes="(min-width: 1024px) 555px, (min-width: 640px) 485px, 380px"
                  className="object-contain object-bottom drop-shadow-[0_14px_22px_rgba(17,19,24,0.18)] dark:drop-shadow-[0_18px_28px_rgba(0,0,0,0.58)]"
                />

                {/* Steady Suit-Mounted Arc Reactor Core Glow & Subtle Optical Glint (pinned to chest 55.2%, 25.3%) */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[55.2%] top-[25.3%] h-[11.2%] w-[11.2%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-90 hero-arc-core"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[55.2%] top-[25.3%] h-[1.3%] w-[20%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-80 hero-arc-flare"
                />

                {/* Steady Helmet Visor Eye Cyan Glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[49.6%] top-[13.7%] h-[0.95%] w-[2.1%] -translate-x-1/2 -translate-y-1/2 rotate-[12deg] rounded-full opacity-85 dark:opacity-100 hero-eye-glint"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[52.8%] top-[14%] h-[0.95%] w-[1.9%] -translate-x-1/2 -translate-y-1/2 -rotate-[8deg] rounded-full opacity-85 dark:opacity-100 hero-eye-glint"
                />
              </div>
            </div>

            {/* Front Plane (z-20): Silhouette-masked hollow outlines synced to Iron Man's hover while text stays fixed */}
            <div
              aria-hidden="true"
              className="pointer-events-none select-none absolute inset-0 z-20 hero-front-anim"
            >
              <div className="h-full w-full hero-ironman-mask hero-float">
                <div className="flex h-full w-full flex-col items-center justify-center text-center hero-float-counter">
                  <span className="block text-[clamp(2.65rem,9.8vw,9.25rem)] font-black leading-[0.88] tracking-[-0.045em] hero-front-outline">
                    MARVEL RIVALS
                  </span>
                  <span className="block text-[clamp(3.9rem,15vw,13.75rem)] font-black leading-[0.86] tracking-[-0.06em] hero-front-outline">
                    PATCHLOG
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Horizon Divider + Aligned Lower Content Container */}
        <div className="relative z-20 border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)]">
          <div className="mx-auto max-w-[1200px] px-6 sm:px-10 py-8 sm:py-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <h1 className="text-[clamp(1.875rem,3.6vw,3rem)] font-black leading-[1.1] tracking-[-0.03em] text-[var(--text-primary)] break-keep">
                마블 라이벌즈 패치, 핵심만 바로 읽다
              </h1>
              <p className="mt-3 max-w-[52ch] type-body text-[var(--text-secondary)] break-keep">
                영문 패치노트를 인게임 스킬명과 단축키 그대로 번역하고, 버프와 너프 수치 변화까지 한눈에 정리합니다.
              </p>
            </div>

            <Link
              href="/patch"
              prefetch={false}
              className="group relative inline-flex self-start md:self-auto shrink-0 items-center gap-3 overflow-hidden rounded-sm bg-[var(--accent)] px-7 py-3.5 type-sm font-bold text-white transition-[transform] duration-150 active:scale-[0.98]"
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
      </section>

      {/* SECTION 2: EDITORIAL BROADSHEET SPREAD */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] py-20 sm:py-28">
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
                  하루 3회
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
                className="group relative py-8 sm:py-10 px-3 sm:px-5 grid grid-cols-1 sm:grid-cols-12 gap-3 sm:gap-8 items-start transition-colors duration-150 hover:bg-[var(--bg-canvas)]"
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

      {/* SECTION 3: REAL SERVICE ARCHITECTURE (CLEAN 5-STAGE SCHEMATIC, CONCISE COPY) */}
      <section
        id="process"
        className="scroll-mt-20 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="type-heading font-black text-[var(--text-primary)] pb-1 sm:pb-3 break-keep">
              실제 서비스 아키텍처
            </h2>
            <p className="text-xs font-semibold tabular-nums text-[var(--text-muted)]">
              번역 모델 · <span className="text-[var(--text-secondary)]">GPT-6 Luna</span>
            </p>
          </div>

          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-px bg-[var(--border-hairline)] p-px rounded-sm">
            {ARCHITECTURE_STAGES.map((stage, index) => (
              <li
                key={stage.step}
                className={`group relative flex flex-col bg-[var(--bg-surface)] p-6 transition-colors duration-150 hover:bg-[var(--bg-canvas)] ${
                  stage.highlight
                    ? "z-10 ring-1 ring-[var(--accent)]"
                    : ""
                }`}
              >
                <div className="flex items-center justify-between gap-2 pb-3.5 mb-4 border-b border-[var(--border-hairline)]">
                  <span
                    className={`type-sm font-bold tabular-nums tracking-tight ${
                      stage.highlight
                        ? "text-[var(--accent)]"
                        : "text-[var(--text-muted)]"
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
                <p className="mt-2 type-sm text-[var(--text-secondary)] leading-relaxed break-keep">
                  {stage.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* SECTION 4: INTERACTIVE HERO PATCH SHEET (TRANSLATED PATCHLOG AS DEFAULT) */}
      <section className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] py-16 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 border border-[var(--border-hairline)] rounded-sm overflow-hidden">
            {/* Left: Studio-Lit Hero Cutout Stage */}
            <div
              className="relative isolate lg:col-span-4 flex flex-col justify-between overflow-hidden px-6 pt-6 pb-5 sm:px-7 min-h-[340px] sm:min-h-[380px] lg:min-h-[450px] transition-[background-color] duration-300"
              style={{ backgroundColor: activeHero.stageBg }}
            >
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
                <p className="type-body font-black tracking-tight">
                  {activeHero.koName}
                </p>
                <p className="type-sm font-semibold text-white/75">
                  {activeHero.role}
                </p>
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
                <span className="type-sm font-semibold text-white/80">
                  영웅 예시
                </span>
                <div
                  role="tablist"
                  aria-label="영웅 예시 선택"
                  className="inline-flex rounded-sm bg-black/45 p-1"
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

            {/* Right: Authentic Patch Note Reader (Patchlog Translated Default) */}
            <div className="lg:col-span-8 flex flex-col justify-between bg-[var(--bg-surface)] px-6 py-8 sm:px-10 sm:py-10 lg:px-12">
              <div>
                <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between pb-6 border-b border-[var(--border-hairline)]">
                  <h2 className="type-heading font-black text-[var(--text-primary)] break-keep">
                    패치노트를 읽는 방식이
                    <br />
                    달라집니다
                  </h2>

                  {/* Connected Mode Switch: Patchlog (default) -> Raw English */}
                  <div
                    role="tablist"
                    aria-label="보기 방식 전환"
                    className="inline-flex self-start sm:self-end rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1 gap-1 shrink-0"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === "patchlog"}
                      onClick={() => setViewMode("patchlog")}
                      className={`px-3.5 py-1.5 rounded-[3px] type-sm font-bold transition-[background-color,color] duration-150 ${
                        viewMode === "patchlog"
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      패치로그
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === "raw"}
                      onClick={() => setViewMode("raw")}
                      className={`px-3.5 py-1.5 rounded-[3px] type-sm font-bold transition-[background-color,color] duration-150 ${
                        viewMode === "raw"
                          ? "bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      영문 원문
                    </button>
                  </div>
                </div>

                {/* Live Document Canvas: stack ALL heroes × BOTH modes in same grid cell so height NEVER jumps */}
                <div className="pt-7 grid">
                  {HERO_SAMPLES.map((hero) => {
                    const isPatchlogActive =
                      hero.id === activeHero.id && viewMode === "patchlog";
                    const isRawActive =
                      hero.id === activeHero.id && viewMode === "raw";

                    return (
                      <div key={hero.id} className="contents">
                        {/* Patchlog Translated Layer */}
                        <div
                          aria-hidden={!isPatchlogActive}
                          className={`col-start-1 row-start-1 transition-opacity duration-150 ${
                            isPatchlogActive
                              ? "opacity-100 pointer-events-auto"
                              : "opacity-0 pointer-events-none select-none"
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                            <h3 className="type-body font-extrabold text-[var(--text-primary)]">
                              {hero.koName} · {hero.patchLabel}
                            </h3>
                            <span className="type-sm tabular-nums text-[var(--text-muted)]">
                              {hero.kstDate}
                            </span>
                          </div>

                          <div className="border-t border-[var(--border-hairline)] pt-5 space-y-4">
                            <p className="type-body text-[var(--text-secondary)] max-w-[62ch] break-keep">
                              {hero.translatedIntro}
                            </p>
                            <ul className="list-disc pl-5 space-y-3.5">
                              {hero.translatedBullets.map(
                                (segments, bulletIndex) => (
                                  <li
                                    key={bulletIndex}
                                    className="type-body text-[var(--text-secondary)] max-w-[62ch] break-keep"
                                  >
                                    {segments.map((segment, segIndex) => {
                                      if (segment.type === "skill") {
                                        return (
                                          <span
                                            key={segIndex}
                                            className="text-[var(--text-primary)] font-medium"
                                          >
                                            <u className="underline decoration-1 underline-offset-4">
                                              {segment.name}
                                            </u>
                                            {segment.keybind
                                              ? `(${segment.keybind})`
                                              : null}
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
                                      return (
                                        <span key={segIndex}>{segment.text}</span>
                                      );
                                    })}
                                  </li>
                                )
                              )}
                            </ul>
                          </div>
                        </div>

                        {/* Raw English Layer */}
                        <div
                          aria-hidden={!isRawActive}
                          className={`col-start-1 row-start-1 transition-opacity duration-150 ${
                            isRawActive
                              ? "opacity-100 pointer-events-auto"
                              : "opacity-0 pointer-events-none select-none"
                          }`}
                        >
                          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
                            <h3 className="type-body font-extrabold text-[var(--text-primary)]">
                              {hero.rawEnglish.header}
                            </h3>
                            <span className="type-sm tabular-nums text-[var(--text-muted)]">
                              {hero.utcDate}
                            </span>
                          </div>

                          <div className="border-t border-[var(--border-hairline)] pt-5 space-y-4">
                            <p className="type-body text-[var(--text-secondary)] max-w-[62ch]">
                              {hero.rawEnglish.intro}
                            </p>
                            <ul className="list-disc pl-5 space-y-3">
                              {hero.rawEnglish.lines.map((line) => (
                                <li
                                  key={line}
                                  className="type-body text-[var(--text-muted)] max-w-[62ch]"
                                >
                                  {line}
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: CLOSING EDITORIAL BAND WITH LAYERED MARVEL RIVALS BACKDROP */}
      <section className="bg-[var(--bg-canvas)] py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
          <div className="relative isolate overflow-hidden rounded-sm border border-[var(--border-hairline)] bg-[#0d1017] px-7 py-14 sm:px-14 sm:py-20 flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <Image
              src={CTA_BG_IMAGE}
              alt=""
              fill
              sizes="(min-width: 1200px) 1120px, 100vw"
              className="object-cover object-center opacity-55"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#0d1017]/95 via-[#0d1017]/75 to-[#0d1017]/35"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-25 blur-3xl [background:radial-gradient(circle,var(--accent)_0%,transparent_70%)]"
            />

            <div className="relative z-10 max-w-xl">
              <h2 className="text-[clamp(1.875rem,4vw,3.125rem)] font-black leading-[1.08] tracking-[-0.03em] text-white break-keep">
                다음 랭크 전에
                <br />
                변경점부터 확인하세요
              </h2>
              <p className="mt-4 max-w-[48ch] type-body text-white/80 break-keep">
                영웅 밸런스 조정부터 시즌 업데이트와 실시간 티어 변화까지, 게임에 들어가기 전 필요한 정보만 빠르게 확인할 수 있습니다.
              </p>
            </div>

            <div className="relative z-10 shrink-0">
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
