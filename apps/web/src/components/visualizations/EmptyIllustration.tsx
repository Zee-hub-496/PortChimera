/** Small original illustration for empty states: a ship on two waves. Decorative. */
export default function EmptyIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 72"
      aria-hidden="true"
      focusable="false"
      className={`h-16 w-auto ${className}`}
    >
      <path
        d="M0 52c13 0 13-6 26-6s13 6 26 6 13-6 26-6 13 6 26 6 13-6 26-6 13 6 30 6v20H0z"
        fill="var(--accent-soft)"
      />
      <path
        d="M0 62c13 0 13-5 26-5s13 5 26 5 13-5 26-5 13 5 26 5 13-5 26-5 13 5 30 5v10H0z"
        fill="var(--violet)"
        fillOpacity="0.35"
      />
      <rect x="62" y="22" width="9" height="8" rx="1" fill="var(--teal)" />
      <rect x="72" y="22" width="9" height="8" rx="1" fill="var(--purple)" />
      <rect x="67" y="14" width="9" height="8" rx="1" fill="var(--violet)" />
      <rect x="90" y="18" width="10" height="12" rx="1.5" fill="var(--line)" />
      <path
        d="M50 30h62l-6 12a5 5 0 0 1-4 2H60a5 5 0 0 1-4-2z"
        fill="var(--fg)"
        fillOpacity="0.85"
      />
    </svg>
  );
}
