import { Link } from 'react-router-dom';
import { Compass, FileSearch, Lock, Route } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import HeroScene from '../components/visualizations/HeroScene.tsx';

const VALUE_PROPS = [
  { Icon: FileSearch, text: 'AI reads trade documents and shows where each value was found.' },
  { Icon: Compass, text: 'Fixed rules flag possible inconsistencies for manual verification.' },
  { Icon: Route, text: 'Compare fastest, cheapest and lowest-risk sea routes.' },
  { Icon: Lock, text: 'Each account only sees its own shipments and documents.' },
];

/**
 * Split-screen frame for Login and Register. Left: branding. Right: the form (children).
 * @param {{title: string, subtitle?: string, children: import('react').ReactNode, footer?: import('react').ReactNode}} props
 */
export default function AuthSplit({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-[calc(100vh-4rem)] lg:grid-cols-2">
      <aside className="bg-grid relative hidden overflow-hidden bg-[#0b1020] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="bg-glow absolute inset-0" aria-hidden="true" />
        <div className="relative">
          <h2 className="max-w-md text-3xl font-semibold tracking-tight">
            Understand the disruption. Protect the shipment.
          </h2>
          <ul className="mt-8 max-w-md space-y-4">
            {VALUE_PROPS.map(({ Icon, text }) => (
              <li key={text} className="flex gap-3 text-sm opacity-90">
                <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <HeroScene caption={false} className="relative mt-8" />
        <p className="relative text-xs opacity-70">
          Findings are possible inconsistencies that need manual verification.
        </p>
      </aside>
      <section className="flex flex-col justify-center px-6 py-12">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" aria-label="PortChimera home" className="mb-8 inline-block lg:hidden">
            <Logo />
          </Link>
          <h1 className="text-3xl font-semibold tracking-tight text-fg">{title}</h1>
          {subtitle && <p className="mt-2 text-sm text-muted">{subtitle}</p>}
          <div className="mt-6">{children}</div>
          {footer && <div className="mt-6 text-sm text-muted">{footer}</div>}
          <ThemeToggle className="mt-8" />
        </div>
      </section>
    </div>
  );
}
