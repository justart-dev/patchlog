"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignInButton, SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { useEffect, useState, useRef } from "react";
import { ThemeToggle } from "./theme-toggle";

type NavItem = {
  name: string;
  href: string;
  blank?: boolean;
};

const navItems: NavItem[] = [
  { name: "소개", href: "/" },
  { name: "패치노트", href: "/patch" },
  { name: "티어표", href: "/tier-list" },
  { name: "사이트 통계", href: "https://cloud.umami.is/share/X4DLIuA7E54r6Fi9", blank: true },
];

export function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);

  const isHomeHero = pathname === "/";
  const overHero = isHomeHero && !scrolled && !isMenuOpen;

  useEffect(() => {
    setMounted(true);

    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();

    const handleClickOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header
      ref={navRef}
      className={`fixed inset-x-0 top-0 z-[100] transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        overHero
          ? "bg-transparent border-b border-transparent text-white"
          : "bg-[var(--header-bg)] backdrop-blur-md border-b border-[var(--border-hairline)] text-[var(--text-primary)]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-6 sm:px-10">
        <div className="flex h-full items-center gap-9 min-w-0">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-sm"
          >
            <span
              aria-hidden="true"
              className="inline-block h-5 w-1.5 -skew-x-12 bg-[var(--accent)]"
            />
            <span className="text-xl font-black tracking-[-0.04em] leading-none">
              PATCHLOG
            </span>
          </Link>

          <nav aria-label="주요 메뉴" className="hidden md:flex items-center gap-1">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : !item.blank && pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  target={item.blank ? "_blank" : "_self"}
                  rel={item.blank ? "noopener noreferrer" : undefined}
                  prefetch={item.href === "/patch" ? false : undefined}
                  className={`inline-flex items-center gap-1 px-3.5 py-2 rounded-sm type-sm font-semibold whitespace-nowrap transition-[color,background-color] duration-150 ${
                    overHero
                      ? isActive
                        ? "text-white bg-white/12"
                        : "text-white/75 hover:text-white hover:bg-white/10"
                      : isActive
                        ? "text-[var(--text-primary)] bg-[var(--bg-subtle)]"
                        : "text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span>{item.name}</span>
                  {item.blank ? (
                    <span
                      aria-hidden="true"
                      className="text-[11px] opacity-60 leading-none"
                    >
                      ↗
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <ThemeToggle overHero={overHero} />

          {mounted ? (
            <div className="flex items-center">
              <SignedOut>
                <SignInButton mode="modal">
                  <button
                    type="button"
                    className={`h-9 px-4 type-sm font-bold rounded-sm transition-[background-color,color,transform] duration-150 active:scale-[0.98] ${
                      overHero
                        ? "bg-white text-[#111318] hover:bg-[var(--accent)] hover:text-white"
                        : "bg-[var(--text-primary)] text-[var(--bg-canvas)] hover:bg-[var(--accent)] hover:text-white"
                    }`}
                  >
                    로그인
                  </button>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  <UserButton
                    afterSignOutUrl="/"
                    appearance={{
                      elements: {
                        avatarBox: "h-7 w-7",
                        userButtonTrigger: "rounded-full focus:shadow-none focus-visible:ring-0",
                      },
                    }}
                  />
                </div>
              </SignedIn>
            </div>
          ) : (
            <div className="h-9 w-[72px] rounded-sm bg-white/10" />
          )}

          <div className="md:hidden flex items-center">
            <button
              type="button"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-sm transition-[background-color,color] duration-150 ${
                overHero
                  ? "text-white hover:bg-white/12"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
              }`}
              aria-expanded={isMenuOpen}
              aria-label={isMenuOpen ? "메뉴 닫기" : "메뉴 열기"}
            >
              <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {isMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {isMenuOpen && (
        <nav
          aria-label="모바일 메뉴"
          className="md:hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4 shadow-lg"
        >
          <div className="flex flex-col divide-y divide-[var(--border-hairline)]">
            {navItems.map((item) => {
              const isActive =
                item.href === "/"
                  ? pathname === "/"
                  : !item.blank && pathname.startsWith(item.href);

              return (
                <Link
                  key={`${item.href}-mobile`}
                  href={item.href}
                  target={item.blank ? "_blank" : "_self"}
                  rel={item.blank ? "noopener noreferrer" : undefined}
                  prefetch={item.href === "/patch" ? false : undefined}
                  className={`flex w-full items-center justify-between py-3 pl-3 type-sm font-semibold border-l-2 transition-colors duration-150 ${
                    isActive
                      ? "border-[var(--accent)] text-[var(--text-primary)]"
                      : "border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                  onClick={() => setIsMenuOpen(false)}
                >
                  <span>{item.name}</span>
                  {item.blank ? (
                    <span aria-hidden="true" className="text-[var(--text-muted)]">
                      ↗
                    </span>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
