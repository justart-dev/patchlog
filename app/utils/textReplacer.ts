import { heroMap } from "./heroMap";

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const titlePhraseReplacements: Array<[string, string]> = [
  ["What's New In", "신규 콘텐츠"],
  ["What New In", "신규 콘텐츠"],
  ["Whats New In", "신규 콘텐츠"],
  ["What Is New In", "신규 콘텐츠"],
  ["Instructions for Enabling", ""],
  ["Dev Vision", "개발자 비전"],
  ["Performance Optimization", "성능 최적화"],
  ["Combat Mechanics", "전투 메커니즘"],
  ["Combat Mechanic", "전투 메커니즘"],
  ["Patch Notes", "패치노트"],
  ["Patch Note", "패치노트"],
  ["Balance Update", "밸런스 업데이트"],
  ["Balance Changes", "밸런스 변경사항"],
  ["Balance Post", "밸런스 패치"],
  ["Hotfix Update", "핫픽스 업데이트"],
  ["Hotfix", "핫픽스"],
  ["Extra Balance", "추가 밸런스"],
  ["Performance", "성능"],
  ["Optimization", "최적화"],
  ["Update", "업데이트"],
  ["Version", "버전"],
  ["Season", "시즌"],
  ["Arrives", "출시"],
  ["Enabling", "활성화"],
  ["Enable", "활성화"],
  ["Mechanics", "메커니즘"],
  ["Mechanic", "메커니즘"],
  ["Combat", "전투"],
  ["Notes", "노트"],
  ["Balance", "밸런스"],
  ["Extra", "추가"],
  ["Guide", "가이드"],
  ["In-Game", "인게임"],
  ["In Game", "인게임"],
];

const titleAliases: Record<string, string> = {
  "Marvel Rivals": "마블 라이벌즈",
  Cap: "캡틴 아메리카",
};

function normalizeTitleWhitespace(title: string) {
  return title
    .replace(/[’`]/g, "'")
    .replace(/\s*[:|/]\s*/g, " ")
    .replace(/\s*&\s*/g, " 및 ")
    .replace(/\s*-\s*/g, " ")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function replaceTitleWords(input: string, replacements: Array<[string, string]>) {
  let result = input;

  replacements.forEach(([english, korean]) => {
    const pattern = new RegExp(`\\b${escapeRegex(english)}\\b`, "gi");
    result = result.replace(pattern, korean);
  });

  return result;
}

export function replaceEnglishTitles(title: string): string {
  if (!title) return title;

  let result = normalizeTitleWhitespace(title);
  const needsGuideSuffix = /^Instructions for Enabling\b/i.test(result);

  Object.entries(titleAliases).forEach(([english, korean]) => {
    const pattern = new RegExp(`\\b${escapeRegex(english)}\\b`, "gi");
    result = result.replace(pattern, korean);
  });

  Object.entries(heroMap).forEach(([english, korean]) => {
    const pattern = new RegExp(`\\b${escapeRegex(english)}\\b`, "gi");
    result = result.replace(pattern, korean);
  });

  result = replaceTitleWords(result, titlePhraseReplacements);
  result = result.replace(/([가-힣A-Za-z0-9])'s\b/g, "$1의");
  result = result.replace(/\bAnd\b/gi, "및");
  result = result.replace(/\bWhat의\s+new\s+in\b/gi, "신규 콘텐츠");
  result = result.replace(/\bWhat\s+new\s+in\b/gi, "신규 콘텐츠");
  result = result.replace(/\bWhat\s+is\s+new\s+in\b/gi, "신규 콘텐츠");
  result = result.replace(/^Regarding\b\s*/i, "");
  result = result.replace(/^On\b\s*/i, "");
  result = result.replace(/^How to\b\s*/i, "");

  result = result
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.])/g, "$1")
    .replace(/\b및\s+및\b/g, "및")
    .replace(/\b업데이트\s+패치노트\b/g, "업데이트 패치노트")
    .replace(/\b밸런스\s+패치노트\b/g, "밸런스 패치노트")
    .trim();

  if (needsGuideSuffix && !result.endsWith("안내") && !result.endsWith("가이드")) {
    result = `${result} 안내`.trim();
  }

  result = result
    .replace(/\s{2,}/g, " ")
    .replace(/\s+안내$/, " 안내")
    .trim();

  return result;
}

const GENERIC_BARE_SKILL_EXCLUSIONS = new Set([
  "연계 공격",
  "기본 공격",
  "일반 공격",
  "근접 공격",
  "원거리 공격",
  "특수 공격",
  "치유 능력",
  "강화 상태",
]);

const STANDARD_COMMAND_LABELS = new Set([
  "(좌클릭)",
  "(우클릭)",
  "(패시브)",
  "(궁극기)",
  "(Shift)",
  "(E)",
  "(Q)",
  "(C)",
  "(F)",
  "(X)",
  "(Z)",
  "(Ctrl)",
  "(Space)",
]);

export function wrapSkillsWithUnderline(
  html: string,
  skillMap: Record<string, string>
) {
  const skillNames = Array.from(new Set(Object.values(skillMap))).sort(
    (a, b) => b.length - a.length
  );
  if (skillNames.length === 0) return html;

  const withUltimateVariant = (skillName: string): string[] => {
    const variants = [skillName];
    if (skillName.endsWith("(Q)")) {
      variants.push(skillName.replace(/\(Q\)$/, "(궁극기)"));
    } else if (skillName.endsWith("(궁극기)")) {
      variants.push(skillName.replace(/\(궁극기\)$/, "(Q)"));
    }
    return variants;
  };

  const splitSkillAndCommand = (value: string) => {
    const match = value.match(
      /^(.*?)(\((?:좌클릭|우클릭|패시브|궁극기|Shift|E|Q|C|F|X|Z|Ctrl|Space|기타|협공 스킬|스킬|스페이스 바)\))$/
    );
    if (!match) {
      return { label: value, command: "" };
    }
    return { label: match[1], command: match[2] };
  };

  // 태그·기존 <u>...</u>·제목(<h1~h3>)은 건드리지 않고 본문 텍스트만 변환
  const replaceOutsideProtectedTags = (
    input: string,
    transform: (text: string) => string
  ) => {
    const tokens = input.split(/(<u\b[^>]*>[\s\S]*?<\/u>|<h[1-3]\b[^>]*>[\s\S]*?<\/h[1-3]>|<[^>]+>)/gi);
    return tokens
      .map((token, index) => (index % 2 === 1 ? token : transform(token)))
      .join("");
  };

  let result = html;

  // 1차: "스킬명(단축키)" 정확 일치 항목에 밑줄 적용 (긴 이름 우선)
  skillNames.forEach((skillName) => {
    const { label, command } = splitSkillAndCommand(skillName);
    const replacement = command ? `<u>${label}</u>${command}` : `<u>${label}</u>`;

    withUltimateVariant(skillName).forEach((variant) => {
      const fullSkillPattern = new RegExp(escapeRegex(variant), "g");
      result = replaceOutsideProtectedTags(result, (text) =>
        text.replace(fullSkillPattern, replacement)
      );
    });
  });

  // 2차: 일반 패치 버그 수정 등에서 단축키 없이 등장한 단독 스킬명 보강
  const bareCandidates = skillNames
    .map((skillName) => splitSkillAndCommand(skillName))
    .filter(({ label, command }) => {
      if (!STANDARD_COMMAND_LABELS.has(command)) return false;
      const trimmed = label.trim();
      if (GENERIC_BARE_SKILL_EXCLUSIONS.has(trimmed)) return false;
      return trimmed.replace(/\s+/g, "").length >= 4;
    })
    .sort((a, b) => b.label.length - a.label.length);

  const seenBare = new Set<string>();
  bareCandidates.forEach(({ label, command }) => {
    const trimmed = label.trim();
    if (seenBare.has(trimmed)) return;
    seenBare.add(trimmed);
    const barePattern = new RegExp(`${escapeRegex(trimmed)}(?!\\s*\\()`, "g");
    const replacement = `<u>${trimmed}</u>${command}`;
    result = replaceOutsideProtectedTags(result, (text) =>
      text.replace(barePattern, replacement)
    );
  });

  return result;
}

export function convertYouTubePreviewTags(html: string): string {
  // [previewyoutube="VIDEO_ID;full"][/previewyoutube] 패턴을 YouTube 임베드로 변환
  const youtubePattern = /\[previewyoutube="([^;]+);[^"]*"\]\[\/previewyoutube\]/g;
  const validVideoIdPattern = /^[A-Za-z0-9_-]{11}$/;

  return html.replace(youtubePattern, (_match, rawVideoId: string) => {
    const videoId = rawVideoId.trim();
    if (!validVideoIdPattern.test(videoId)) return "";
    return `
      <div class="youtube-embed-container" style="position: relative; padding-bottom: 56.25%; height: 0; margin: 20px 0;">
        <iframe
          src="https://www.youtube.com/embed/${videoId}"
          style="position: absolute; top: 0; left: 0; width: 100%; height: 100%;"
          frameborder="0"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
          title="YouTube video player">
        </iframe>
      </div>
    `.trim();
  });
}
