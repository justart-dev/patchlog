import Link from "next/link";

export default function Footer() {
  return (
    <div className="py-12">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-12 mb-10">
        <div className="md:col-span-7">
          <div className="mb-4 inline-flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="inline-block h-4 w-1.5 -skew-x-12 bg-[var(--accent)]"
            />
            <p className="text-xl font-black tracking-[-0.04em] leading-none text-[var(--text-primary)]">
              PATCHLOG
            </p>
          </div>
          <p className="type-sm leading-relaxed text-[var(--text-secondary)] max-w-md break-keep">
            마블 라이벌즈의 실시간 패치 데이터를 정밀 분석하고 아카이빙하는 비공식 팬 서비스입니다. 가장 빠르고 정확한 한국어 번역을 제공합니다.
          </p>
        </div>

        <div className="md:col-span-5">
          <p className="mb-5 text-[11px] font-bold uppercase tracking-[0.22em] text-[var(--text-muted)]">
            Links
          </p>
          <div className="flex flex-wrap gap-2.5">
            {[
              { label: "소개", href: "/" },
              { label: "패치노트", href: "/patch" },
              { label: "영웅·티어표", href: "/tier-list" },
              { label: "사이트 통계", href: "https://cloud.umami.is/share/X4DLIuA7E54r6Fi9", external: true },
            ].map((link) => {
              const className =
                "inline-flex items-center gap-1.5 px-4 py-2.5 type-sm font-bold tracking-tight rounded-sm bg-[var(--text-primary)] text-[var(--bg-canvas)] transition-[background-color,color,transform] duration-150 hover:bg-[var(--accent)] hover:text-white active:scale-[0.98]";
              return link.external ? (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={className}
                >
                  <span>{link.label}</span>
                  <span aria-hidden="true" className="text-[11px] opacity-75">
                    ↗
                  </span>
                </a>
              ) : (
                <Link
                  key={link.label}
                  href={link.href}
                  prefetch={link.href === "/patch" ? false : undefined}
                  className={className}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <div className="h-px bg-[var(--border-hairline)] mb-8" />

      <div className="space-y-3 text-xs font-medium leading-relaxed text-[var(--text-muted)]">
        <p>© PATCHLOG. This is an unofficial fan platform and is not affiliated with NetEase Games or Marvel. All game content and copyrights belong to their respective owners.</p>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-[11px] font-bold uppercase tracking-[0.14em] opacity-70">
          <span>Marvel Rivals: NetEase Games</span>
          <span>Steam: Valve Corporation</span>
        </div>
      </div>
    </div>
  );
}
