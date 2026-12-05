import { cx } from '../lib/format'

/**
 * Scale mark: an open book with a spark above it.
 *
 * The tile keeps the mark legible on every theme, including the dark and
 * high-contrast palettes, without swapping the artwork itself.
 */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  return (
    <span className={cx('inline-flex select-none items-center gap-2.5', className)}>
      <span className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-[10px] bg-[#F4F0E8] shadow-soft ring-1 ring-black/5">
        <svg viewBox="0 0 64 64" className="h-8 w-8" fill="none" aria-hidden>
          <path
            d="M32 3C33.2 8.5 35.5 10.8 41 12C35.5 13.2 33.2 15.5 32 21C30.8 15.5 28.5 13.2 23 12C28.5 10.8 30.8 8.5 32 3Z"
            fill="#6D4AFF"
          />
          <g fill="#0D1B2A">
            <path d="M3 26C3 23 5 21 8 21C19 21 28 27 31 35C31.5 37 30 38.5 28 37.5C21 33 13 29 5 29C3.5 29 3 28 3 26Z" />
            <path d="M61 26C61 23 59 21 56 21C45 21 36 27 33 35C32.5 37 34 38.5 36 37.5C43 33 51 29 59 29C60.5 29 61 28 61 26Z" />
            <path d="M3 43C3 40 5 38 8 38C19 39 28 46 31 55C31.5 58 29.5 60 27 58.5C21 52 13 47 5 47C3.5 47 3 45 3 43Z" />
            <path d="M61 43C61 40 59 38 56 38C45 39 36 46 33 55C32.5 58 34.5 60 37 58.5C43 52 51 47 59 47C60.5 47 61 45 61 43Z" />
          </g>
        </svg>
      </span>
      {!compact ? (
        <span className="font-display text-[1.35rem] font-semibold tracking-tight text-ink">
          Scale<span className="text-[#6D4AFF]">.</span>
        </span>
      ) : null}
    </span>
  )
}
