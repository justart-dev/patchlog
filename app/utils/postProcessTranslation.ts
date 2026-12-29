import { heroMap } from "./heroMap";
import { systemGlossary } from "./systemGlossary";
import { replaceEnglishTitles } from "./textReplacer";
import { restoreProtectedTermPlaceholders } from "./translationProtection";

function escapeRegex(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function replaceMappedTerm(content: string, englishName: string, koreanName: string) {
  const escaped = escapeRegex(englishName);
  const startsWithWord = /^[A-Za-z0-9]/.test(englishName);
  const endsWithWord = /[A-Za-z0-9]$/.test(englishName);
  const pattern = new RegExp(
    `${startsWithWord ? "(^|[^A-Za-z0-9])" : ""}(${escaped})${endsWithWord ? "(?=$|[^A-Za-z0-9])" : ""}`,
    "g"
  );

  return content.replace(pattern, (...args) => {
    const prefix = startsWithWord ? args[1] : "";
    return `${prefix}${koreanName}`;
  });
}

interface PostProcessOptions {
  translatedContent: string;
  skillMap: Record<string, string>;
  protectedTerms: string[];
}

export function postProcessTranslation(options: PostProcessOptions): string {
  let { translatedContent, skillMap, protectedTerms } = options;

  // 1) skillMap 기반 치환 (긴 이름 우선)
  const sortedSkillEntries = Object.entries(skillMap).sort(
    ([a], [b]) => b.length - a.length
  );
  const KEY_LABEL = "(?:좌클릭|우클릭|패시브|궁극기|Shift|E|Q|C|F|X|Z|Ctrl|Space|기타)";

  sortedSkillEntries.forEach(([englishName, koreanName]) => {
    const englishPattern = new RegExp(
      `${escapeRegex(englishName)}(\\s*\\(${KEY_LABEL}\\))?`,
      "g"
    );
    translatedContent = translatedContent.replace(englishPattern, koreanName);

    const koreanMatch = koreanName.match(/^(.+?)\((.+)\)$/);
    if (koreanMatch) {
      const [, nameOnly] = koreanMatch;
      const nameOnlyPattern = new RegExp(
        `${escapeRegex(nameOnly)}(?!\([^)]*\))`,
        "g"
      );
      translatedContent = translatedContent.replace(nameOnlyPattern, koreanName);
    }
  });

  // 2) 중복 키 표기 및 잔여 nbsp/빈 제목 정리
  translatedContent = translatedContent
    .replace(
      /(\((?:좌클릭|우클릭|패시브|궁극기|Shift|E|Q|C|F|X|Z|Ctrl|Space)\))(?:\1)+/g,
      "$1"
    )
    .replace(/&nbsp;|&#160;|\u00A0/gi, " ")
    .replace(/<h([1-3])[^>]*>\s*<\/h\1>/gi, "");

  // 3) heroMap 기반 영웅명 치환
  const sortedHeroEntries = Object.entries(heroMap).sort(
    ([a], [b]) => b.length - a.length
  );
  sortedHeroEntries.forEach(([englishName, koreanName]) => {
    const possessivePattern = new RegExp(
      `\\b${escapeRegex(englishName)}['']s\\b`,
      "g"
    );
    translatedContent = translatedContent.replace(
      possessivePattern,
      `${koreanName}의`
    );

    const heroPattern = new RegExp(`\\b${escapeRegex(englishName)}\\b`, "g");
    translatedContent = translatedContent.replace(heroPattern, koreanName);
  });

  // 4) systemGlossary 기반 용어 치환
  Object.entries(systemGlossary)
    .sort(([a], [b]) => b.length - a.length)
    .forEach(([englishName, koreanName]) => {
      translatedContent = replaceMappedTerm(
        translatedContent,
        englishName,
        koreanName
      );
    });

  // 5) LLM 잔여 표현 정규화
  translatedContent = translatedContent
    .replace(/체인-CC\s*보호/g, "연속 CC 보호")
    .replace(/체인 CC\s*보호/g, "연속 CC 보호")
    .replace(/체인-CC\s*\(군중 제어\)\s*보호/g, "연속 CC 보호")
    .replace(/체인 CC\s*\(군중 제어\)\s*보호/g, "연속 CC 보호")
    .replace(/체인-CC/g, "연속 CC")
    .replace(/체인 CC/g, "연속 CC")
    .replace(/쥐스/g, "\uC96C\uC2A4")
    .replace(/쯤스/g, "\uC96C\uC2A4")
    .replace(/The 퍼니셔/g, "퍼니셔");

  // 6) 강인함 조사 보정
  const correctedTenacityParticles: Record<string, string> = {
    를: "을",
    는: "은",
    가: "이",
    와: "과",
    로: "으로",
    랑: "이랑",
  };
  translatedContent = translatedContent.replace(
    /(강인함(?:<\/[^>]+>)*)(를|는|가|와|로|랑)/g,
    (_, termWithTags, particle) => `${termWithTags}${correctedTenacityParticles[particle] ?? particle}`
  );

  // 7) 보호용 플레이스홀더 복원 (매핑 없는 스킬 영어 복원)
  translatedContent = restoreProtectedTermPlaceholders(
    translatedContent,
    protectedTerms
  );

  // 8) 복원된 원문 영어에 대해 skillMap / heroMap / systemGlossary 치환 재적용
  // 8a) skillMap 재적용 (step 1에서 치환되었더라도 복원 과정에서 영문이 돌아올 수 있음)
  const sortedSkillEntries2 = Object.entries(skillMap).sort(
    ([a], [b]) => b.length - a.length
  );
  sortedSkillEntries2.forEach(([englishName, koreanName]) => {
    const englishPattern = new RegExp(escapeRegex(englishName), "g");
    translatedContent = translatedContent.replace(englishPattern, koreanName);
  });

  // 8b) heroMap 재적용
  const sortedHeroEntries2 = Object.entries(heroMap).sort(
    ([a], [b]) => b.length - a.length
  );
  sortedHeroEntries2.forEach(([englishName, koreanName]) => {
    const possessivePattern = new RegExp(
      `\\b${escapeRegex(englishName)}['']s\\b`,
      "g"
    );
    translatedContent = translatedContent.replace(
      possessivePattern,
      `${koreanName}의`
    );

    const heroPattern = new RegExp(`\\b${escapeRegex(englishName)}\\b`, "g");
    translatedContent = translatedContent.replace(heroPattern, koreanName);
  });

  // 8c) systemGlossary 재적용
  Object.entries(systemGlossary)
    .sort(([a], [b]) => b.length - a.length)
    .forEach(([englishName, koreanName]) => {
      translatedContent = replaceMappedTerm(
        translatedContent,
        englishName,
        koreanName
      );
    });

  // 9) 공홈 원문 제목(artTitle) 영어 한국어화
  translatedContent = translatedContent.replace(
    /(<h1 class="artTitle">)(.*?)(<\/h1>)/g,
    (_, open: string, inner: string, close: string) =>
      `${open}${replaceEnglishTitles(inner)}${close}`
  );

  return translatedContent;
}