import { systemGlossary } from "./systemGlossary";

const PROTECTED_TOKEN_REGEX =
  /(<[^>]+>|\[previewyoutube=[\s\S]*?\[\/previewyoutube\]|https?:\/\/[^\s<>"']+|__\w+_PLACEHOLDER_\d+__)/gi;

// 한글·태그 경계 밖에서 연속된 영문 문장/구절을 찾는다.
const ENGLISH_SPAN_REGEX =
  /[A-Za-z][A-Za-z0-9'’"\-–—:,.!?()/+% ]*[A-Za-z0-9.!?)]/g;

// 한글과 섞여서 남기 쉬운 패치노트 영문 동사/시스템 용어 패턴
const MIXED_LEAK_REGEX =
  /\b(?:Remove|Removes|Removed|Removing|Increase|Increases|Increased|Reduce|Reduces|Reduced|Decrease|Decreases|Decreased|Adjust|Adjusts|Adjusted|Grant|Grants|Granted|Restore|Restores|Restored|Team-Up\s+Anchor|Bonus\s+Health|Regenerative\s+Shields?)\b/;

const ALLOWED_SINGLE_WORDS = new Set([
  "pve",
  "pvp",
  "mvp",
  "pc",
  "psn",
  "ps4",
  "ps5",
  "xbox",
  "nsw",
  "ui",
  "ux",
  "api",
  "dps",
  "aoe",
  "cc",
  "hud",
  "fps",
  "gg",
  "afk",
  "dc",
  "xp",
  "hp",
  "kst",
  "utc",
  "et",
  "pt",
  "html",
  "vfx",
  "sfx",
  "url",
  "youtube",
  "discord",
  "twitch",
  "steam",
]);

function trimOuterWhitespace(raw: string): {
  leading: string;
  core: string;
  trailing: string;
} {
  const leadingMatch = raw.match(/^\s*/);
  const trailingMatch = raw.match(/\s*$/);
  const leading = leadingMatch ? leadingMatch[0] : "";
  const trailing = trailingMatch ? trailingMatch[0] : "";
  const core = raw.slice(leading.length, raw.length - trailing.length);
  return { leading, core, trailing };
}

/**
 * 영문 문장/구절로 판단할 만큼 충분히 긴 영문 스팬인지 확인한다.
 * - 영단어(2글자 이상) 3개 이상
 * - 허용 약어만 나열된 경우는 제외
 * - 최소 1개 이상 소문자 포함 (대문자 약어 조합 오탐 방지)
 */
export function isUntranslatedEnglishSpan(raw: string): boolean {
  const { core } = trimOuterWhitespace(raw);
  if (!core) return false;
  if (/[가-힣]/.test(core)) return false;

  const words = core.match(/[A-Za-z]{2,}/g) ?? [];
  if (words.length < 3) return false;

  const meaningfulWords = words.filter(
    (w) => !ALLOWED_SINGLE_WORDS.has(w.toLowerCase())
  );
  if (meaningfulWords.length < 2) return false;

  return /[a-z]/.test(core);
}

/**
 * 텍스트 노드 전체가 재번역 대상인지 판단한다.
 * 1) 미번역 영문 문장/구절 포함 (예: "Remove the Team-Up Anchor 50 Bonus Health.")
 * 2) 한영 혼용 패치노트 누락 표현 포함 (예: "Remove Team-Up Anchor 보너스 5% 피해 증가.")
 *
 * 단, HTML 태그·URL·YouTube 태그·플레이스홀더는 이미 분리된 상태에서 호출된다.
 */
export function needsEnglishRepair(textNode: string): boolean {
  const { core } = trimOuterWhitespace(textNode);
  if (!core || !/[A-Za-z]/.test(core)) return false;

  // 한영 혼용 누락 표현(예: "Remove Team-Up Anchor 보너스 5% 피해 증가.")
  if (MIXED_LEAK_REGEX.test(core)) return true;

  ENGLISH_SPAN_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ENGLISH_SPAN_REGEX.exec(core)) !== null) {
    if (isUntranslatedEnglishSpan(match[0])) {
      return true;
    }
  }

  return false;
}

/**
 * HTML 태그·URL·YouTube 태그·플레이스홀더를 건드리지 않고
 * 재번역이 필요한 텍스트 노드 목록(문맥 유지를 위해 전체 노드 기준)을 추출한다.
 */
export function findUntranslatedEnglishSpans(html: string): string[] {
  if (!html) return [];

  const found = new Set<string>();
  const parts = html.split(PROTECTED_TOKEN_REGEX);

  for (let i = 0; i < parts.length; i += 2) {
    const textNode = parts[i];
    if (!textNode) continue;
    const { core } = trimOuterWhitespace(textNode);
    if (needsEnglishRepair(core)) {
      found.add(core);
    }
  }

  return Array.from(found);
}

/**
 * 번역된 텍스트 노드 매핑을 사용해 HTML 텍스트 노드 내부만 제자리(in-place) 치환한다.
 * HTML 태그, 이미지, YouTube 태그, 정상 번역된 텍스트 노드는 절대 건드리지 않는다.
 */
export function applyEnglishSpanReplacements(
  html: string,
  replacements: Map<string, string>
): string {
  if (!html || replacements.size === 0) return html;

  const parts = html.split(PROTECTED_TOKEN_REGEX);
  for (let i = 0; i < parts.length; i += 2) {
    const textNode = parts[i];
    if (!textNode) continue;
    const { leading, core, trailing } = trimOuterWhitespace(textNode);
    const replaced = replacements.get(core);
    if (replaced) {
      parts[i] = `${leading}${replaced}${trailing}`;
    }
  }

  return parts.join("");
}

interface RepairEnglishOptions {
  html: string;
  skillMap: Record<string, string>;
  model: string;
  openaiApiKey: string;
  maxSpans?: number;
}

export interface RepairEnglishResult {
  html: string;
  detectedCount: number;
  repairedCount: number;
  remainingSpans: string[];
  durationMs: number;
}

/**
 * 1차 번역 결과에서 미번역 영문/한영 혼용 텍스트 노드를 문장 통째로 JSON 재번역해 제자리 치환한다.
 * 실패하거나 응답 형식이 맞지 않으면 원본 HTML을 그대로 반환해 부작용을 방지한다.
 */
export async function repairUntranslatedEnglishSpans(
  options: RepairEnglishOptions
): Promise<RepairEnglishResult> {
  const { html, skillMap, model, openaiApiKey, maxSpans = 80 } = options;
  const detected = findUntranslatedEnglishSpans(html);

  if (detected.length === 0) {
    return {
      html,
      detectedCount: 0,
      repairedCount: 0,
      remainingSpans: [],
      durationMs: 0,
    };
  }

  const targets = detected.slice(0, maxSpans);
  const matchedMappings: Array<[string, string]> = [];

  for (const [en, ko] of Object.entries(skillMap)) {
    if (targets.some((t) => t.toLowerCase().includes(en.toLowerCase()))) {
      matchedMappings.push([en, ko]);
    }
  }
  for (const [en, ko] of Object.entries(systemGlossary)) {
    if (
      en.length >= 4 &&
      targets.some((t) => t.toLowerCase().includes(en.toLowerCase()))
    ) {
      matchedMappings.push([en, ko]);
    }
  }

  const glossaryHint =
    matchedMappings.length > 0
      ? `\n\nExact terminology mappings to use:\n${matchedMappings
          .map(([k, v]) => `- "${k}" -> "${v}"`)
          .join("\n")}`
      : "";

  const start = Date.now();
  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model,
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You polish and complete leftover English or mixed English-Korean fragments from Marvel Rivals patch notes into natural, uniform official-style Korean. " +
              "Rewrite each fragment as a single cohesive Korean sentence/clause — do NOT leave half-translated English verbs or nouns. " +
              "Preserve exact numbers, percentages, units, and arrows (use '→' for numeric changes like '45 → 50으로'). " +
              "Use consistent terminology: Team-Up Anchor -> 팀업 앵커, Bonus Health -> 추가 체력, Regenerative Shield -> 재생 보호막. " +
              "Examples:\n" +
              "- \"Remove the Team-Up Anchor 50 Bonus Health.\" -> \"팀업 앵커의 추가 체력 50을 제거합니다.\"\n" +
              "- \"Remove Team-Up Anchor 보너스 5% 피해 증가.\" -> \"팀업 앵커의 피해 보너스 5%를 제거합니다.\"\n" +
              "Return a JSON object: {\"translations\": [\"...\", ...]} with the EXACT same array length and order as the input." +
              glossaryHint,
          },
          {
            role: "user",
            content: JSON.stringify({ fragments: targets }),
          },
        ],
      }),
    });
    const durationMs = Date.now() - start;

    if (!response.ok) {
      return {
        html,
        detectedCount: detected.length,
        repairedCount: 0,
        remainingSpans: detected,
        durationMs,
      };
    }

    const data = await response.json();
    const rawContent = data.choices?.[0]?.message?.content;
    if (!rawContent) {
      return {
        html,
        detectedCount: detected.length,
        repairedCount: 0,
        remainingSpans: detected,
        durationMs,
      };
    }

    const parsed = JSON.parse(rawContent) as { translations?: unknown };
    if (
      !Array.isArray(parsed.translations) ||
      parsed.translations.length !== targets.length
    ) {
      return {
        html,
        detectedCount: detected.length,
        repairedCount: 0,
        remainingSpans: detected,
        durationMs,
      };
    }

    const replacements = new Map<string, string>();
    targets.forEach((source, idx) => {
      const candidate = parsed.translations?.[idx];
      if (typeof candidate !== "string") return;
      const trimmed = candidate.trim();
      if (trimmed && trimmed !== source) {
        replacements.set(source, trimmed);
      }
    });

    const nextHtml = applyEnglishSpanReplacements(html, replacements);
    const remainingSpans = findUntranslatedEnglishSpans(nextHtml);

    return {
      html: nextHtml,
      detectedCount: detected.length,
      repairedCount: replacements.size,
      remainingSpans,
      durationMs,
    };
  } catch {
    return {
      html,
      detectedCount: detected.length,
      repairedCount: 0,
      remainingSpans: detected,
      durationMs: Date.now() - start,
    };
  }
}
