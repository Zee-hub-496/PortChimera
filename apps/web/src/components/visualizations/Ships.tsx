import type { SVGProps } from 'react';

/** Original vector cargo ship with stacked containers. Decorative: hidden from assistive tech. */
export function CargoShip(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 120 56" aria-hidden="true" focusable="false" {...props}>
      <g>
        <rect x="26" y="20" width="14" height="9" rx="1" fill="#12b8a6" />
        <rect x="41" y="20" width="14" height="9" rx="1" fill="#a855f7" />
        <rect x="56" y="20" width="14" height="9" rx="1" fill="#2368e8" />
        <rect x="33" y="11" width="14" height="9" rx="1" fill="#6d5dfb" />
        <rect x="48" y="11" width="14" height="9" rx="1" fill="#12b8a6" />
        <rect x="76" y="14" width="16" height="15" rx="1.5" fill="#e6e8f0" />
        <rect x="79" y="17" width="10" height="3" rx="0.5" fill="#2368e8" />
        <rect x="82" y="8" width="4" height="6" rx="1" fill="#f3f5ff" />
        <path d="M6 29h104l-9 15a6 6 0 0 1-5 3H20a6 6 0 0 1-5-3z" fill="#f3f5ff" />
        <path d="M13 38h95l-3 6H16z" fill="#e5535d" opacity="0.9" />
      </g>
    </svg>
  );
}

/** Original vector tanker: long low hull with deck pipes. Decorative. */
export function Tanker(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 140 48" aria-hidden="true" focusable="false" {...props}>
      <g>
        <rect x="14" y="20" width="84" height="6" rx="2" fill="#2368e8" />
        <path d="M30 20v-4M50 20v-4M70 20v-4M90 20v-4" stroke="#a5aec5" strokeWidth="1.5" />
        <rect x="104" y="10" width="18" height="16" rx="1.5" fill="#e6e8f0" />
        <rect x="108" y="13" width="10" height="3" rx="0.5" fill="#2368e8" />
        <rect x="112" y="4" width="4" height="6" rx="1" fill="#f3f5ff" />
        <path d="M4 26h132l-11 15a6 6 0 0 1-5 3H20a6 6 0 0 1-5-3z" fill="#f3f5ff" />
        <path d="M12 35h116l-3 5H16z" fill="#12b8a6" opacity="0.9" />
      </g>
    </svg>
  );
}
