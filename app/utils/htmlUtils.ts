/**
 * HTML 문자열에 가독성을 위한 스타일을 추가하는 함수
 * @param html 변환할 HTML 문자열
 * @returns 스타일이 적용된 HTML 문자열
 */
export function addStylesToHtml(html: string): string {
  if (!html) return "";

  const OPTIMIZABLE_IMAGE_HOSTS = new Set([
    "r.res.easebar.com",
    "clan.cloudflare.steamstatic.com",
    "shared.akamai.steamstatic.com",
    "cdn.akamai.steamstatic.com",
  ]);

  const toOptimizedImageUrl = (rawUrl: string): string => {
    const clean = rawUrl.trim().replace(/&amp;/g, "&");
    if (!/^https:\/\//i.test(clean)) return clean;
    try {
      const parsed = new URL(clean);
      if (OPTIMIZABLE_IMAGE_HOSTS.has(parsed.hostname)) {
        return `/_next/image?url=${encodeURIComponent(clean)}&w=1200&q=75`;
      }
    } catch {
      // 잘못된 URL은 원본 그대로 유지
    }
    return clean;
  };

  const toSafeImageTag = (rawUrl: string) => {
    const url = rawUrl.trim().replace(/&amp;/g, "&");
    if (!/^https?:\/\//i.test(url)) return "";
    const finalUrl = toOptimizedImageUrl(url);
    const escapedUrl = finalUrl
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    return `<img src="${escapedUrl}" alt="patch image" loading="lazy" decoding="async" />`;
  };

  // 이스케이프 문자 제거
  html = html
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, "\r")
    .replace(/\\t/g, "\t")
    .replace(/\\"/g, '"')
    .replace(/\\'/g, "'")
    .replace(/\\\\/g, "\\")
    // STEAM_CLAN_IMAGE 플레이스홀더 치환
    .replace(
      /\{STEAM_CLAN_IMAGE\}/g,
      "https://clan.cloudflare.steamstatic.com/images"
    );

  // nbsp/연속 공백 정리 (모바일에서 단어 간격이 과하게 벌어지는 현상 방지)
  html = html
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/\u00A0/g, " ")
    .replace(/<h([1-3])[^>]*>\s*<\/h\1>/gi, "");

  // 페이지 헤더에 제목·날짜가 이미 표시되므로 본문 선두의 원문 머리말 및 중복 h1 제거
  html = html
    .replace(/<h1[^>]*class=["'][^"']*artTitle[^"']*["'][^>]*>[\s\S]*?<\/h1>/gi, "")
    .replace(/<p[^>]*class=["'][^"']*\bdate\b[^"']*["'][^>]*>[\s\S]*?<\/p>/gi, "")
    .replace(
      /^(\s*(?:<(?:div|section|article|header)[^>]*>\s*)*)<h1[^>]*>[\s\S]*?<\/h1>\s*/i,
      "$1"
    );
  html = html.replace(/>([^<]+)</g, (full, textContent) => {
    const normalized = textContent
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\s+\n/g, "\n");
    return `>${normalized}<`;
  });

  // BBCode 이미지 태그를 HTML 이미지 태그로 변환
  // 예: [img src="https://..."] / [img src='https://...'] / [img]https://...[/img]
  html = html
    .replace(/\[img\s+src=["']([^"']+)["']\s*\]/gi, (_, src) => toSafeImageTag(src))
    .replace(/\[img\]([\s\S]*?)\[\/img\]/gi, (_, src) => toSafeImageTag(src));

  // 기존 HTML <img>의 허용된 외부 이미지도 Next.js /_next/image(WebP/AVIF, w=1200)로 경유시켜 용량 절감
  html = html.replace(/<img\b([^>]*)>/gi, (_full, rawAttrs: string) => {
    const isSelfClosing = rawAttrs.trimEnd().endsWith("/");
    let nextAttrs = (isSelfClosing ? rawAttrs.trimEnd().slice(0, -1) : rawAttrs).replace(
      /\bsrc=(["'])([^"']+)\1/i,
      (srcMatch, quote: string, srcVal: string) => {
        if (srcVal.startsWith("/_next/image")) return srcMatch;
        const optimized = toOptimizedImageUrl(srcVal);
        if (optimized === srcVal) return srcMatch;
        return `src=${quote}${optimized}${quote}`;
      }
    );
    if (!/\bloading=/i.test(nextAttrs)) {
      nextAttrs += ' loading="lazy"';
    }
    if (!/\bdecoding=/i.test(nextAttrs)) {
      nextAttrs += ' decoding="async"';
    }
    return `<img${nextAttrs}${isSelfClosing ? " />" : ">"}`;
  });

  // 한 문단에 붙은 번호 목록(예: "1. ... 2. ... 3. ...")을 줄바꿈 처리
  html = html.replace(/<p([^>]*)>([\s\S]*?)<\/p>/gi, (full, attrs, content) => {
    let formatted = content;
    const hasNumberedItems = /\d+\./.test(formatted);

    // 1) 번호 목록 줄바꿈 (예: "1. ... 2. ... 3. ...")
    if (hasNumberedItems) {
      // "4.<br />엘사..." 같은 케이스를 "4. 엘사..."로 정규화
      formatted = formatted.replace(/(\d+\.)\s*(<br\s*\/?>|\r?\n)\s*/gi, "$1 ");
      formatted = formatted.replace(/\s+(?=\d+\.\s)/g, "<br />");
    }

    // 2) 아이템 나열 줄바꿈 (예: "토르 - ... 스칼렛 위치 - ...")
    const hyphenItemCount = (formatted.match(/\s-\s/g) || []).length;
    if (!hasNumberedItems && hyphenItemCount >= 2) {
      const itemRegex =
        /([가-힣A-Za-z0-9][가-힣A-Za-z0-9 .:'"()&+/]*?\s-\s.*?)(?=\s+[가-힣A-Za-z0-9][가-힣A-Za-z0-9 .:'"()&+/]*?\s-\s|$)/g;
      const matches = [...formatted.matchAll(itemRegex)];

      if (matches.length >= 2) {
        const firstIndex = matches[0].index ?? 0;
        const prefix = formatted.slice(0, firstIndex).trim();
        const items = matches.map((m) => m[1].trim());

        // "5." 같은 번호 접두어는 첫 아이템 앞에 붙여서 줄 분리를 막음
        if (/^\d+\.$/.test(prefix) && items.length > 0) {
          items[0] = `${prefix} ${items[0]}`;
          formatted = items.join("<br />");
        } else {
          formatted = `${prefix ? `${prefix}<br />` : ""}${items.join("<br />")}`;
        }
      } else {
        formatted = formatted.replace(/:\s*/g, ":<br />");
      }
    }

    return `<p${attrs}>${formatted}</p>`;
  });

  // 공통 스타일링 함수
  const addStyle = (tag: string, style: string) => {
    const regex = new RegExp(`<${tag}(\\s+[^>]*)?\\/?>`, "gi");
    return html.replace(regex, (match, group) => {
      const isSelfClosing = match.trimEnd().endsWith("/>");
      let attributes = group ? group.trim() : "";
      // self-closing 태그의 trailing 슬래시는 attributes에서 분리
      if (isSelfClosing && attributes.endsWith("/")) {
        attributes = attributes.slice(0, -1).trim();
      }

      if (attributes.includes("style=")) {
        const styledAttrs = attributes.replace(
          /style=(["'])([^"']*)\1/i,
          (_, quote, styleValue) => `style="${styleValue} ${style}"`
        );
        return `<${tag}${attributes ? ` ${styledAttrs}` : styledAttrs}${
          isSelfClosing ? " />" : ">"
        }`;
      } else {
        const attrPrefix = attributes ? ` ${attributes}` : "";
        return `<${tag}${attrPrefix} style="${style}"${
          isSelfClosing ? " />" : ">"
        }`;
      }
    });
  };

  // 제목 스타일 (다크모드 대응)
  html = addStyle(
    "h1",
    "font-weight: 800; font-size: 2rem; line-height: 1.3; margin: 2rem 0 1rem; color: #111827; letter-spacing: -0.02em;"
  );
  html = addStyle(
    "h2",
    "font-weight: 800; font-size: 1.625rem; line-height: 1.35; margin: 1.5rem 0 0.5rem; color: #1f2937; letter-spacing: -0.015em;"
  );

  html = addStyle(
    "h3",
    "font-weight: 700; font-size: 1.25rem; line-height: 1.45; margin: 1.25rem 0 0.5rem; color: #374151; letter-spacing: -0.01em;"
  );

  // 문단 스타일 (더 나은 가독성)
  html = addStyle(
    "p",
    "margin: 0 0 0.625rem; font-size: 1.0625rem; line-height: 1.6; color: #4b5563; word-break: keep-all; letter-spacing: -0.003em; text-align: left; word-spacing: normal; white-space: normal;"
  );

  // 목록 스타일
  html = addStyle(
    "ul",
    "list-style-type: disc; padding-left: 1.75rem; margin: 0.5rem 0 1rem;"
  );
  html = addStyle(
    "ol",
    "list-style-type: decimal; padding-left: 1.75rem; margin: 0.5rem 0 1rem;"
  );
  html = addStyle(
    "li",
    "margin-bottom: 0.375rem; font-size: 1.0625rem; line-height: 1.55; color: #4b5563; padding-left: 0.25rem;"
  );

  // 링크 스타일 (더 현대적인 스타일)
  html = addStyle(
    "a",
    "color: #2563eb; text-decoration: none; font-weight: 500; border-bottom: 1px solid #93c5fd; transition: all 0.2s; padding-bottom: 1px;"
  );

  // 코드 블록 스타일
  html = addStyle(
    "code",
    "background-color: #f3f4f6; color: #1f2937; padding: 0.15rem 0.5rem; border-radius: 0.375rem; font-family: 'SF Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 0.9375rem; font-weight: 500;"
  );
  html = addStyle(
    "pre",
    "background-color: #f9fafb; color: #374151; border: 1px solid #e5e7eb; padding: 1rem 1.25rem; border-radius: 0.875rem; overflow-x: auto; margin: 1.25rem 0 1.5rem; font-size: 0.9375rem; line-height: 1.65; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);"
  );

  // 이미지 스타일 (더 세련된 그림자)
  html = addStyle(
    "img",
    "margin: 1.5rem 0; border-radius: 0.875rem; max-width: 100%; height: auto; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);"
  );

  // 인용구 스타일 (더 현대적인 디자인)
  html = addStyle(
    "blockquote",
    "border-left: 4px solid #3b82f6; background: linear-gradient(to right, #eff6ff, #f9fafb); padding: 1rem 1.25rem; margin: 1.25rem 0 1.5rem; color: #4b5563; font-style: normal; border-radius: 0 0.75rem 0.75rem 0; box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);"
  );

  // 구분선 및 표 스타일
  html = addStyle("hr", "border: 0; border-top: 2px solid #e5e7eb; margin: 2rem 0;");
  html = addStyle("table", "width: 100%; border-collapse: collapse; margin: 1.25rem 0 1.5rem; border: 1px solid #e5e7eb; border-radius: 0.75rem; overflow: hidden;");
  html = addStyle("th", "text-align: left; font-weight: 700; color: #1f2937; background-color: #f9fafb; border-bottom: 2px solid #e5e7eb; padding: 0.875rem 1rem; font-size: 0.9375rem;");
  html = addStyle("td", "border-bottom: 1px solid #f3f4f6; padding: 0.875rem 1rem; color: #4b5563; font-size: 1rem;");

  // 새로운 효과 / 신규 효과 / 신규 작동 방식 형광펜 하이라이트 (증가/감소와 동일한 인라인 스타일, 색상만 녹색)
  html = html.replace(
    /((?:새로운|신규)\s*(?:효과|작동\s*방식))[:：]\s*/gi,
    '<span style="display: inline; padding: 0 0.14rem; border-radius: 0.12rem; background: linear-gradient(180deg, transparent 38%, rgba(220, 252, 231, 0.82) 38%); box-shadow: inset 0 -0.07em 0 rgba(187, 247, 208, 0.45); font-weight: 700; color: #166534; line-height: 1.15;">$1</span>: '
  );

  // 수치 변경사항 가독성 개선: 화살표 수치 구간 전체는 bold, 증가/감소 단어만 색상 강조
  const valuePattern =
    "[0-9]+(?:,[0-9]{3})*(?:\\.[0-9]+)?(?:m\\/s|\\/s|m²|HP\\/s|HP|프레임|%|초|발|도|s|m|px|개|명|회|배)?(?:\\([0-9]+(?:\\.[0-9]+)?(?:m|s|초|%)\\))?";
  const formatChangeSegment = (oldValue: string, newValue: string) => {
    return `<strong style="font-weight: 800; color: #111827;">${oldValue} → ${newValue}</strong>`;
  };

  const formatDirectionWord = (word: string) => {
    const isPositive = word === "증가" || word === "상향";
    const color = isPositive ? "#1d4ed8" : "#b91c1c";
    const bgColor = isPositive
      ? "linear-gradient(180deg, transparent 38%, rgba(219, 234, 254, 0.78) 38%)"
      : "linear-gradient(180deg, transparent 38%, rgba(254, 242, 242, 0.82) 38%)";
    const boxShadow = isPositive
      ? "inset 0 -0.07em 0 rgba(191, 219, 254, 0.42)"
      : "inset 0 -0.07em 0 rgba(254, 202, 202, 0.42)";
    return `<span style="display: inline; margin-left: 0.06rem; padding: 0 0.14rem; border-radius: 0.12rem; background: ${bgColor}; box-shadow: ${boxShadow}; font-weight: 700; color: ${color}; line-height: 1.15;">${word}</span>`;
  };

  const arrowChangeRegex = new RegExp(`(${valuePattern})\\s*[→➡]\\s*(${valuePattern})`, "g");
  const fromToRegex = new RegExp(`(${valuePattern})\\s*에서\\s*(${valuePattern})\\s*(으?로)`, "g");
  const objectToRegex = new RegExp(`(${valuePattern})\\s*를\\s*(${valuePattern})\\s*(로)`, "g");
  const objectToEuRegex = new RegExp(`(${valuePattern})\\s*을\\s*(${valuePattern})\\s*(으로)`, "g");

  // HTML 태그 내부(속성/URL 등)는 건드리지 않고 텍스트 노드에서만 수치/방향 단어 강조
  html = html.replace(/(<[^>]+>)|([^<]+)/g, (match, tag, textNode) => {
    if (tag) return match;
    let out = textNode;
    // 한국어 서술형 수치 변경("45에서 50으로")은 중복 없이 "45 → 50으로"로 정규화
    out = out.replace(
      fromToRegex,
      (_: string, oldValue: string, newValue: string, particle: string) =>
        `${formatChangeSegment(oldValue, newValue)}${particle}`
    );
    out = out.replace(
      objectToRegex,
      (_: string, oldValue: string, newValue: string, particle: string) =>
        `${formatChangeSegment(oldValue, newValue)}${particle}`
    );
    out = out.replace(
      objectToEuRegex,
      (_: string, oldValue: string, newValue: string, particle: string) =>
        `${formatChangeSegment(oldValue, newValue)}${particle}`
    );
    // 이미 화살표로 작성된 수치 구간도 bold 처리
    out = out.replace(
      arrowChangeRegex,
      (_: string, oldValue: string, newValue: string) =>
        formatChangeSegment(oldValue, newValue)
    );
    return out;
  });

  // 증가/감소/상향/하향 어간 색상 처리 (HTML 태그 내부는 제외)
  html = html.replace(
    /(<[^>]+>)|(증가|감소|상향|하향)/g,
    (match, tag, direction) => (tag ? match : formatDirectionWord(direction))
  );

  return html;
}

const DANGEROUS_TAGS =
  "script|style|object|embed|link|meta|base|form|svg|math|template|noscript|textarea|title|input|button|select|option";

const YOUTUBE_EMBED_SRC =
  /\bsrc\s*=\s*["']https:\/\/(www\.)?(youtube\.com|youtube-nocookie\.com)\/embed\/[A-Za-z0-9_-]{11}(?:\?[^"']*)?["']/i;

function decodeBasicEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&#(\d+);?/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    })
    .replace(/&colon;/gi, ":")
    .replace(/&tab;/gi, "")
    .replace(/&newline;/gi, "");
}

function isSafeUrlAttribute(rawValue: string): boolean {
  const normalized = decodeBasicEntities(rawValue)
    .replace(/[\x00-\x20\x7f]+/g, "")
    .trim();
  if (!normalized) return true;
  if (normalized.startsWith("#") || (normalized.startsWith("/") && !normalized.startsWith("//"))) {
    return true;
  }
  if (/^https?:\/\//i.test(normalized)) {
    return true;
  }
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(normalized)) {
    return true;
  }
  return false;
}

export function sanitizeHtml(html: string): string {
  if (!html) return "";

  const pairedDanger = new RegExp(
    `<\\s*(${DANGEROUS_TAGS})\\b[\\s\\S]*?<\\s*\\/\\s*\\1\\s*>`,
    "gi"
  );
  const singleDanger = new RegExp(
    `<\\s*\\/?\\s*(${DANGEROUS_TAGS})\\b[^>]*\\/?>`,
    "gi"
  );

  let out = html
    // Remove dangerous HTML tags (run twice to neutralize nested obfuscated tags)
    .replace(pairedDanger, "")
    .replace(singleDanger, "")
    .replace(pairedDanger, "")
    .replace(singleDanger, "")
    // Remove inline event handlers (including slash-separated variants) and dangerous attrs
    .replace(/[\s/]+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/[\s/]+(srcdoc|formaction|dynsrc|lowsrc)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    // Validate URL-bearing attributes against strict safe protocol allowlist
    .replace(
      /\s(href|src|xlink:href|poster|action)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
      (match, _attr, _quoted, dq, sq, bare) => {
        const value = dq ?? sq ?? bare ?? "";
        return isSafeUrlAttribute(value) ? match : "";
      }
    );

  // Restrict <iframe> strictly to YouTube embed URLs
  out = out.replace(/<iframe\b([^>]*)>[\s\S]*?<\/iframe>/gi, (match, attrs: string) =>
    YOUTUBE_EMBED_SRC.test(attrs) ? match : ""
  );
  out = out.replace(/<iframe\b[^>]*\/?>/gi, (tag) =>
    YOUTUBE_EMBED_SRC.test(tag) ? tag : ""
  );

  return out;
}
