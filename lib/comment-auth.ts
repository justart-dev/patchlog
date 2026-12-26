import crypto from "node:crypto";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ZERO_WIDTH_REGEX = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g;

// Substring match after NFKC + zero-width strip + lowercase + punctuation/space strip
const RESERVED_NICKNAME_SUBSTRINGS = [
  // Brand impersonation
  "patchlog",
  "패치로그",
  "패치로구",
  "패로그",
  "ㅍㅊㄹㄱ",
  // Korean role / official impersonation
  "운영자",
  "운영진",
  "관리자",
  "관리진",
  "총관리",
  "어드민",
  "개발자",
  "제작자",
  "공식",
  "매니저",
  "스태프",
  "주인장",
  "시스템",
  // English role / official impersonation
  "admin",
  "administrator",
  "moderator",
  "operator",
  "official",
  "staff",
  "developer",
  "webmaster",
  "sysop",
  "patchadmin",
].map((s) => s.normalize("NFKC"));

// Exact-match-only short tokens (prevents false positives like "데어데빌"/"devil"/"modern")
const RESERVED_NICKNAME_EXACT = new Set(
  [
    "mod",
    "gm",
    "op",
    "dev",
    "owner",
    "manager",
    "system",
    "운영",
    "관리",
  ].map((s) => s.normalize("NFKC"))
);

function normalizeForImpersonationCheck(input: string): string[] {
  const base = input
    .normalize("NFKC")
    .replace(ZERO_WIDTH_REGEX, "")
    .toLowerCase();

  const rawCompact = base.replace(
    /[\s._\-~!#$%^&*()+=[\]{}|\\;:'",<>/?·•・`]+/g,
    ""
  );
  const compact = rawCompact.replace(/@/g, "");
  const baseDeleet = rawCompact
    .replace(/@/g, "a")
    .replace(/0/g, "o")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t");

  const deleetL = baseDeleet.replace(/1/g, "l");
  const deleetI = baseDeleet.replace(/1/g, "i");

  return [compact, deleetL, deleetI].filter(Boolean);
}

export function isReservedNickname(raw: string): boolean {
  const variants = normalizeForImpersonationCheck(raw);
  if (variants.length === 0) return false;

  if (variants.some((v) => RESERVED_NICKNAME_EXACT.has(v))) {
    return true;
  }

  return RESERVED_NICKNAME_SUBSTRINGS.some((reserved) =>
    variants.some((v) => v.includes(reserved))
  );
}

function getHashSecret(): string {
  const secret =
    process.env.COMMENT_HASH_SECRET ||
    process.env.CRON_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error("Missing server secret for comment hashing");
  }
  return secret;
}

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function isAdminAuthorized(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) return false;
  const authHeader = request.headers.get("authorization");
  if (!authHeader) return false;

  const expected = Buffer.from(`Bearer ${cronSecret}`, "utf8");
  const actual = Buffer.from(authHeader, "utf8");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function isAdminCommentKey(password: unknown): boolean {
  if (typeof password !== "string") return false;
  const candidate = password.trim();
  if (candidate.length < 8) return false;
  const expectedKey = process.env.ADMIN_COMMENT_KEY?.trim();
  if (!expectedKey || expectedKey.length < 8) return false;

  const expected = Buffer.from(expectedKey, "utf8");
  const actual = Buffer.from(candidate, "utf8");
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

export function getClientIp(request: Request): string {
  // Prefer platform-set headers (cannot be spoofed by clients behind Vercel/Cloudflare)
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) {
    const first = vercelForwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  const cfIp = request.headers.get("cf-connecting-ip")?.trim();
  if (cfIp) return cfIp;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }

  return "unknown";
}

export function hashClientIp(ip: string): string {
  return crypto
    .createHmac("sha256", getHashSecret())
    .update(`ip:${ip}`)
    .digest("hex");
}

export function deriveAuthorTag(ip: string): string {
  return crypto
    .createHmac("sha256", getHashSecret())
    .update(`tag:${ip}`)
    .digest("hex")
    .slice(0, 4);
}

export function hashCommentPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto
    .scryptSync(password, salt, 32, { N: 16384, r: 8, p: 1 })
    .toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyCommentPassword(
  password: string,
  storedHash: string | null | undefined
): boolean {
  if (!storedHash || !password) return false;
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 32, {
      N: 16384,
      r: 8,
      p: 1,
    });
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function validateNickname(
  raw: unknown,
  allowReserved = false
): { ok: true; value: string } | { ok: false; error: string; code?: "RESERVED" } {
  if (typeof raw !== "string") {
    return { ok: false, error: "닉네임을 입력해 주세요." };
  }

  const normalized = raw
    .replace(ZERO_WIDTH_REGEX, "")
    .replace(/\s+/g, " ")
    .trim();

  if (normalized.length < 2 || normalized.length > 16) {
    return { ok: false, error: "닉네임은 2~16자 이내로 입력해 주세요." };
  }

  if (/[\r\n\t\x00-\x1f\x7f]/.test(normalized)) {
    return { ok: false, error: "닉네임에 사용할 수 없는 문자가 포함되어 있습니다." };
  }

  if (!allowReserved && isReservedNickname(normalized)) {
    return {
      ok: false,
      code: "RESERVED",
      error: "운영자·공식 명칭과 유사한 닉네임은 사용할 수 없습니다.",
    };
  }

  return { ok: true, value: normalized };
}

export function validatePassword(
  raw: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string" || raw.trim().length < 4) {
    return { ok: false, error: "비밀번호는 4자 이상 입력해 주세요." };
  }
  if (raw.length > 64) {
    return { ok: false, error: "비밀번호는 64자 이하로 입력해 주세요." };
  }
  return { ok: true, value: raw };
}

export function validateContent(
  raw: unknown
): { ok: true; value: string } | { ok: false; error: string } {
  if (typeof raw !== "string") {
    return { ok: false, error: "댓글 내용을 입력해 주세요." };
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "댓글 내용을 입력해 주세요." };
  }
  if (trimmed.length > 1000) {
    return { ok: false, error: "댓글은 1,000자 이내로 입력해 주세요." };
  }
  return { ok: true, value: trimmed };
}

export interface PublicComment {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  parent_comment_id: string | null;
  author_name: string;
  author_tag: string | null;
  is_admin: boolean;
  can_manage: boolean;
}

export function toPublicComment(row: {
  id: string;
  content: string;
  created_at: string;
  updated_at: string;
  parent_comment_id: string | null;
  author_name: string | null;
  author_tag: string | null;
  is_admin: boolean | null;
  password_hash?: string | null;
}): PublicComment {
  return {
    id: row.id,
    content: row.content,
    created_at: row.created_at,
    updated_at: row.updated_at,
    parent_comment_id: row.parent_comment_id,
    author_name: row.author_name || "익명",
    author_tag: row.author_tag || null,
    is_admin: Boolean(row.is_admin),
    can_manage: Boolean(row.password_hash) || Boolean(row.is_admin),
  };
}
