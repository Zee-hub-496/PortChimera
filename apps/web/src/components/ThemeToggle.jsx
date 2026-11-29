import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeProvider.jsx';

const OPTIONS = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

/**
 * Light / System / Dark switch. `compact` shows icons only; `menu` shows icons and labels.
 * @param {{variant?: 'compact'|'menu', className?: string}} props
 */
export default function ThemeToggle({ variant = 'compact', className = '' }) {
  const { choice, setChoice } = useTheme();
  return (
    <div
      role="radiogroup"
      aria-label="Colour theme"
      className={`inline-flex rounded-lg border border-line bg-surface-2 p-0.5 ${className}`}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = choice === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setChoice(value)}
            className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold transition-colors ${
              active ? 'bg-surface text-fg shadow-card' : 'text-muted hover:text-fg'
            }`}
          >
            <Icon size={14} aria-hidden="true" />
            {variant === 'menu' && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}

/**
 * One round button that switches between light and dark. For tight spaces such as the public
 * header. The full Light / System / Dark choice stays in ThemeToggle.
 */
export function ThemeQuickToggle({ className = '' }) {
  const { resolved, setChoice } = useTheme();
  const toDark = resolved !== 'dark';
  return (
    <button
      type="button"
      onClick={() => setChoice(toDark ? 'dark' : 'light')}
      aria-label={toDark ? 'Switch to dark theme' : 'Switch to light theme'}
      title={toDark ? 'Dark theme' : 'Light theme'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:text-fg ${className}`}
    >
      {toDark ? <Moon size={16} aria-hidden="true" /> : <Sun size={16} aria-hidden="true" />}
    </button>
  );
}
