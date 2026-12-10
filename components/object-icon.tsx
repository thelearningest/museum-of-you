import type { MuseumObject } from "@/lib/museum-schema"

type Props = { object: MuseumObject; color: string; className?: string }

export function ObjectIcon({ object, color, className }: Props) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      {ICONS[object](color)}
    </svg>
  )
}

const ICONS: Record<MuseumObject, (c: string) => React.ReactNode> = {
  door: (c) => (
    <>
      <path d="M12 44V12a12 12 0 0 1 24 0v32z" fill={c} />
      <path d="M17 44V14a7 7 0 0 1 14 0v30z" fill="#121212" opacity=".35" />
      <circle cx="28" cy="29" r="1.8" fill="#121212" />
      <rect x="8" y="43" width="32" height="3" rx="1.5" fill={c} />
    </>
  ),
  lamp: (c) => (
    <>
      <circle cx="24" cy="16" r="10" fill={c} />
      <circle cx="21" cy="13" r="3" fill="#fff" opacity=".6" />
      <rect x="22" y="25" width="4" height="15" rx="2" fill={c} />
      <rect x="14" y="40" width="20" height="4" rx="2" fill={c} />
    </>
  ),
  mountain: (c) => (
    <>
      <path d="M3 42 19 12l10 18 4-6 12 18z" fill={c} />
      <path d="m15 19.5 4-7.5 4 7.5-4 2.5z" fill="#fff" opacity=".85" />
    </>
  ),
  key: (c) => (
    <>
      <circle cx="14" cy="24" r="9" fill="none" stroke={c} strokeWidth="5" />
      <rect x="22" y="21.5" width="22" height="5" rx="2" fill={c} />
      <rect x="35" y="26" width="4" height="7" rx="1" fill={c} />
      <rect x="40" y="26" width="4" height="5" rx="1" fill={c} />
    </>
  ),
  book: (c) => (
    <>
      <path d="M4 12c7-2 14-1 19 3v28c-5-4-12-5-19-3z" fill={c} />
      <path d="M44 12c-7-2-14-1-19 3v28c5-4 12-5 19-3z" fill={c} opacity=".75" />
    </>
  ),
  trophy: (c) => (
    <>
      <path d="M13 6h22v10a11 11 0 0 1-22 0z" fill={c} />
      <path d="M13 9H6a7 7 0 0 0 7 9M35 9h7a7 7 0 0 1-7 9" fill="none" stroke={c} strokeWidth="3" />
      <rect x="22" y="27" width="4" height="9" fill={c} />
      <rect x="14" y="36" width="20" height="7" rx="2" fill={c} />
    </>
  ),
}
