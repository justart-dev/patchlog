'use client'

import { useTheme } from '@/lib/theme-provider'
import { SunIcon, MoonIcon, ComputerDesktopIcon } from '@heroicons/react/24/outline'
import { useEffect, useState, useRef } from 'react'

export function ThemeToggle({ overHero = false }: { overHero?: boolean }) {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  if (!mounted) return <div className="w-9 h-9" />

  const themes = [
    { id: 'light', name: '라이트', icon: SunIcon },
    { id: 'dark', name: '다크', icon: MoonIcon },
    { id: 'system', name: '시스템', icon: ComputerDesktopIcon },
  ] as const

  const CurrentIcon = themes.find((t) => t.id === theme)?.icon || ComputerDesktopIcon

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex h-9 w-9 items-center justify-center rounded-sm transition-[background-color,color] duration-150 ${
          overHero
            ? 'text-white/85 hover:text-white hover:bg-white/12'
            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
        }`}
        aria-expanded={isOpen}
        aria-label="테마 전환"
      >
        <CurrentIcon className="h-[18px] w-[18px]" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-32 surface-panel p-1.5 rounded-sm shadow-lg z-[110] text-[var(--text-primary)]">
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTheme(t.id)
                setIsOpen(false)
              }}
              className={`flex w-full items-center gap-2.5 px-3 py-2 rounded-sm type-sm font-semibold transition-[background-color,color] duration-150 ${
                theme === t.id
                  ? 'bg-[var(--text-primary)] text-[var(--bg-canvas)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <t.icon className="h-4 w-4 shrink-0" />
              <span>{t.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
