import { ArrowRight, Bot, Eye, Fuel, Lock, Newspaper, ShieldCheck, UserCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { MaritimeMapLazy } from '../components/MaritimeMapTyped.ts';
import { AnimatedPath } from '../components/motion/AnimatedPath.tsx';
import { ScrollReveal, StaggerContainer, StaggerItem } from '../components/motion/ScrollReveal.tsx';
import { Badge, Card } from '../components/uiKit.ts';
import ArchitectureFlow from '../components/visualizations/ArchitectureFlow.tsx';
import DocumentScan from '../components/visualizations/DocumentScan.tsx';
import HeroScene from '../components/visualizations/HeroScene.tsx';
import { DISCLAIMERS } from '../lib/siteContent.js';
import { SAMPLE_SHIPMENT } from '../lib/samplePorts.js';

function Section({
  id,
  eyebrow,
  title,
  children,
  visual,
  flip = false,
  tone = 'plain',
}: {
  id?: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
  visual: ReactNode;
  flip?: boolean;
  tone?: 'plain' | 'band';
}) {
  return (
    <section
      {...(id ? { id } : {})}
      className={`scroll-mt-20 ${tone === 'band' ? 'border-y border-line bg-surface' : ''}`}
    >
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2 lg:py-20">
        <ScrollReveal className={flip ? 'lg:order-2' : ''}>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">{eyebrow}</p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-fg">{title}</h2>
          <div className="mt-3 space-y-3 text-muted">{children}</div>
        </ScrollReveal>
        <ScrollReveal delay={0.1} className={flip ? 'lg:order-1' : ''}>
          {visual}
        </ScrollReveal>
      </div>
    </section>
  );
}

const heroPrimary =
  'inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#0b1020] hover:bg-[#e6e8f0]';
const heroSecondary =
  'inline-flex items-center gap-2 rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10';

function Hero({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="relative overflow-hidden bg-[#0b1020] text-white">
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_20%_0%,rgba(109,93,251,0.35),transparent_70%)]"
      />
      <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <Badge tone="info">Student project</Badge>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Understand the disruption.{' '}
            <span className="bg-gradient-to-r from-[#8d83ff] to-[#66a0ff] bg-clip-text text-transparent">
              Protect the shipment.
            </span>
          </h1>
          <p className="mt-4 max-w-xl text-lg text-[#c9d0e6]">
            Connect intelligent trade document verification, global maritime intelligence and
            crisis-aware routing to understand shipping risks and make informed operational
            decisions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/demo" className={heroPrimary}>
              Explore Interactive Demo <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to={signedIn ? '/dashboard' : '/register'} className={heroSecondary}>
              {signedIn ? 'Go to dashboard' : 'Get Started'}
            </Link>
          </div>
        </div>
        <HeroScene incident />
      </div>
    </section>
  );
}

function ProductPreview() {
  const { origin, destination, discrepancy } = SAMPLE_SHIPMENT;
  if (!origin || !destination) return null;
  const route = [origin, destination];
  return (
    <section id="platform" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-16 lg:py-20">
      <ScrollReveal className="mx-auto mb-8 max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Platform</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-fg">
          One workspace for documents, news and routes
        </h2>
        <p className="mt-3 text-muted">
          A sample shipment as it appears in the app. The values are made up.
        </p>
      </ScrollReveal>
      <ScrollReveal>
        <Card className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-mono text-sm font-bold text-fg">{SAMPLE_SHIPMENT.number}</p>
              <p className="text-sm text-muted">
                {origin.name} to {destination.name}
              </p>
            </div>
            <Badge tone="warn">{SAMPLE_SHIPMENT.label}</Badge>
          </div>
          <MaritimeMapLazy
            ports={route}
            route={route}
            highlightCodes={[origin.code, destination.code]}
            height={260}
            interactive={false}
            showChokepoints={false}
            fit="route"
            ariaLabel={`Sample route from ${origin.name} to ${destination.name}`}
          />
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-line bg-warn-soft p-3 text-sm">
              <p className="font-bold text-fg">{discrepancy.field} differs</p>
              <p className="mt-0.5 text-fg">
                <span className="tabular font-mono">{discrepancy.a}</span> against{' '}
                <span className="tabular font-mono">{discrepancy.b}</span>. Needs manual
                verification.
              </p>
            </div>
            <div className="rounded-lg border border-line bg-surface-2 p-3 text-sm">
              <p className="font-bold text-fg">Exposure</p>
              <p className="mt-0.5 text-muted">
                A regional news item is compared with the route. Matches are listed as verified or
                uncertain.
              </p>
            </div>
            <div className="rounded-lg border border-line bg-surface-2 p-3 text-sm">
              <p className="font-bold text-fg">Copilot</p>
              <p className="mt-0.5 text-muted">
                Explains findings with sources. It cannot approve or change anything.
              </p>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted">{DISCLAIMERS.sample}</p>
        </Card>
      </ScrollReveal>
    </section>
  );
}

function Problem() {
  const items = [
    [
      'Documents disagree',
      'An invoice, a packing list and a certificate are written by different people.',
    ],
    ['Routes get disrupted', 'A closed port or a security incident can change the best sea route.'],
    ['The two are linked', 'A weight error and a closed port both hold up the same cargo.'],
  ] as const;
  return (
    <section className="mx-auto max-w-6xl px-4 py-16 lg:py-20">
      <ScrollReveal className="mx-auto mb-8 max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">The problem</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-fg">
          Paperwork and routes fail together
        </h2>
      </ScrollReveal>
      <StaggerContainer className="grid gap-4 md:grid-cols-3">
        {items.map(([title, body]) => (
          <StaggerItem key={title}>
            <Card className="h-full p-6">
              <h3 className="text-lg font-bold text-fg">{title}</h3>
              <p className="mt-2 text-sm text-muted">{body}</p>
            </Card>
          </StaggerItem>
        ))}
      </StaggerContainer>
    </section>
  );
}

function VerificationVisual() {
  const rows = [
    ['Gross weight', '500 kg', '650 kg', true],
    ['Invoice number', 'INV-2026-0042', 'INV 2026 0042', false],
    ['Origin country', 'China', 'CN', false],
  ] as const;
  return (
    <Card className="p-4" aria-label="Illustration of two documents compared field by field">
      <div className="grid grid-cols-[1.1fr_1fr_1fr_auto] gap-2 text-xs font-semibold text-muted">
        <span>Field</span>
        <span>Invoice</span>
        <span>Packing list</span>
        <span className="sr-only">Result</span>
      </div>
      <StaggerContainer className="mt-2 space-y-2" gap={0.2}>
        {rows.map(([field, a, b, differs]) => (
          <StaggerItem key={field}>
            <div
              className={`grid grid-cols-[1.1fr_1fr_1fr_auto] items-center gap-2 rounded-lg border p-2 text-sm ${
                differs ? 'border-warn bg-warn-soft' : 'border-line bg-surface-2'
              }`}
            >
              <span className="text-fg">{field}</span>
              <span className="tabular font-mono text-fg">{a}</span>
              <span className="tabular font-mono text-fg">{b}</span>
              <Badge tone={differs ? 'warn' : 'success'}>{differs ? 'Differs' : 'Matches'}</Badge>
            </div>
          </StaggerItem>
        ))}
      </StaggerContainer>
      <p className="mt-3 text-xs text-muted">
        Illustration with synthetic values. The rules understand aliases such as China and CN, and
        different spellings of the same number.
      </p>
    </Card>
  );
}

function ApprovalVisual() {
  const steps = [
    ['AI suggests', 'Bot'],
    ['You review', 'Eye'],
    ['You approve', 'UserCheck'],
  ] as const;
  const icons = { Bot, Eye, UserCheck };
  return (
    <Card className="p-6" aria-label="Three steps: the AI suggests, you review, you approve">
      <ol className="space-y-3">
        {steps.map(([label, icon], i) => {
          const Icon = icons[icon];
          return (
            <li key={label} className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Icon size={18} aria-hidden={true} />
              </span>
              <span className="font-semibold text-fg">{label}</span>
              {i === 0 && <Badge tone="neutral">suggestion only</Badge>}
              {i === 2 && <Badge tone="success">your decision</Badge>}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

function NewsVisual() {
  const rows = [
    ['Security incident', 'Gulf of Aden'],
    ['Port event', 'Red Sea'],
    ['Shipping disruption', 'Strait of Hormuz'],
  ] as const;
  return (
    <Card className="p-4" aria-label="Illustration of a news feed layout">
      <StaggerContainer className="space-y-2" gap={0.15}>
        {rows.map(([category, region]) => (
          <StaggerItem key={category}>
            <div className="rounded-lg border border-line bg-surface-2 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="warn">{category}</Badge>
                <span className="text-xs text-muted">{region}</span>
              </div>
              <div className="skeleton mt-2 h-2.5 w-4/5 rounded" aria-hidden="true" />
              <p className="mt-2 text-xs text-muted">Publisher, time retrieved, link to source</p>
            </div>
          </StaggerItem>
        ))}
      </StaggerContainer>
      <p className="mt-3 text-xs text-muted">
        Layout illustration. Real headlines appear after you sign in, each with its publisher, time
        and link.
      </p>
    </Card>
  );
}

function EnergyVisual() {
  return (
    <Card className="p-4" aria-label="Illustration of a price chart without values">
      <svg viewBox="0 0 400 140" className="h-auto w-full text-accent" role="presentation">
        <g stroke="currentColor" strokeOpacity="0.12">
          {[30, 70, 110].map((y) => (
            <line key={y} x1="0" x2="400" y1={y} y2={y} />
          ))}
        </g>
        <AnimatedPath
          d="M0 100 C40 90 60 60 100 70 S160 110 200 80 S280 30 320 50 S380 40 400 30"
          stroke="currentColor"
          strokeWidth={3}
        />
      </svg>
      <p className="mt-2 text-xs text-muted">
        Illustration only. Energy Watch shows the Brent price from the U.S. Energy Information
        Administration with its date and unit, after you sign in.
      </p>
    </Card>
  );
}

function ExposureVisual() {
  return (
    <Card className="p-4" aria-label="Illustration: a news event near a shipment route">
      <svg viewBox="0 0 400 200" className="h-auto w-full" role="presentation">
        <AnimatedPath d="M30 160 Q200 20 370 150" stroke="var(--teal)" strokeWidth={4} />
        <circle cx="30" cy="160" r="6" fill="var(--teal)" />
        <circle cx="370" cy="150" r="6" fill="var(--teal)" />
        <circle cx="200" cy="52" r="26" fill="var(--warn)" fillOpacity="0.18" />
        <circle cx="200" cy="52" r="7" fill="var(--warn)" />
        <path d="M200 59 L200 92" stroke="var(--warn)" strokeWidth="2" strokeDasharray="4 4" />
      </svg>
      <p className="mt-2 text-xs text-muted">
        Illustrative. A news item near the route is listed as a verified or an uncertain match. The
        app never reroutes a shipment on its own.
      </p>
    </Card>
  );
}

function Trust() {
  const items = [
    [
      Eye,
      'Data transparency',
      'Every news item shows its publisher, publication time, retrieval time and link. Saved snapshots say so.',
    ],
    [
      UserCheck,
      'Human oversight',
      'AI suggests and explains. People approve documents and start every simulation.',
    ],
    [
      Lock,
      'Private by design',
      'Sign-in and row level security limit each account to its own records.',
    ],
    [
      ShieldCheck,
      'Honest limits',
      'Port and route data is illustrative. Findings are possible inconsistencies, not legal advice.',
    ],
  ] as const;
  return (
    <section id="trust" className="scroll-mt-20 mx-auto max-w-6xl px-4 py-16 lg:py-20">
      <ScrollReveal className="mx-auto mb-8 max-w-2xl text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">Trust</p>
        <h2 className="mt-2 text-3xl font-bold tracking-tight text-fg">Clear about what it does</h2>
      </ScrollReveal>
      <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(([Icon, title, body]) => (
          <StaggerItem key={title}>
            <Card className="h-full p-5">
              <span className="inline-flex rounded-lg bg-accent-soft p-2.5 text-accent">
                <Icon size={18} aria-hidden={true} />
              </span>
              <h3 className="mt-3 font-bold text-fg">{title}</h3>
              <p className="mt-1 text-sm text-muted">{body}</p>
            </Card>
          </StaggerItem>
        ))}
      </StaggerContainer>
    </section>
  );
}

function FinalCta({ signedIn }: { signedIn: boolean }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20">
      <ScrollReveal>
        <div className="bg-gradient-brand rounded-2xl px-6 py-12 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Try it on a sample shipment</h2>
          <p className="mx-auto mt-3 max-w-xl opacity-90">
            Open the demo with no account, or create an account to use your own shipments.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/demo" className={heroPrimary}>
              Explore Interactive Demo
            </Link>
            <Link to={signedIn ? '/dashboard' : '/register'} className={heroSecondary}>
              {signedIn ? 'Go to dashboard' : 'Create an account'}
            </Link>
          </div>
        </div>
      </ScrollReveal>
    </section>
  );
}

export default function Landing() {
  const auth = useAuth() as { session?: unknown } | null;
  const signedIn = Boolean(auth?.session);
  return (
    <>
      <Hero signedIn={signedIn} />
      <ProductPreview />
      <Problem />
      <Section
        id="how-it-works"
        tone="band"
        eyebrow="Document intelligence"
        title="See where every value came from"
        visual={<DocumentScan />}
      >
        <p>
          Gemini reads an invoice, a packing list or a certificate of origin and proposes the
          values. Each value comes with the quote it was read from. If the quote does not contain
          the value, the app flags it.
        </p>
      </Section>
      <Section
        eyebrow="Deterministic verification"
        title="Fixed rules compare the documents"
        visual={<VerificationVisual />}
        flip
      >
        <p>
          Weights, totals, parties, goods, dates and countries are compared by plain rules. The same
          inputs always give the same result, and each finding points to its evidence.
        </p>
      </Section>
      <Section
        tone="band"
        eyebrow="Human approval"
        title="Nothing is trusted until you approve it"
        visual={<ApprovalVisual />}
      >
        <p>
          You correct anything wrong and approve each document. You accept, resolve or dismiss each
          finding. AI Pre-Cleared is an internal label, not a customs decision.
        </p>
      </Section>
      <Section
        id="world-monitor"
        eyebrow="World Monitor"
        title="Shipping news with its sources"
        visual={<NewsVisual />}
        flip
      >
        <p>
          News about shipping security, port events and disruptions is collected from GDELT, sorted
          into categories by rules and shown with a link to the original publisher.
        </p>
        <p className="flex items-center gap-2 text-sm">
          <Newspaper size={16} aria-hidden="true" /> Media reports are not official confirmation.
        </p>
      </Section>
      <Section
        id="energy-watch"
        tone="band"
        eyebrow="Energy Watch"
        title="The Brent price, with its date"
        visual={<EnergyVisual />}
      >
        <p>
          Brent crude is a market benchmark, shown for context. It is not a freight rate, and it
          does not change route risk in PortChimera.
        </p>
        <p className="flex items-center gap-2 text-sm">
          <Fuel size={16} aria-hidden="true" /> Data from the U.S. Energy Information
          Administration, several days behind.
        </p>
      </Section>
      <Section
        eyebrow="Shipment exposure"
        title="Which news touches which route"
        visual={<ExposureVisual />}
        flip
      >
        <p>
          The route of each shipment is compared with recent news. A match is listed as verified or
          as uncertain, with the reason. The comparison runs on the server, not in the page.
        </p>
      </Section>
      <Section
        id="crisis-routing"
        tone="band"
        eyebrow="Crisis-aware routing"
        title="Close a port, see the new route"
        visual={<HeroScene incident caption />}
      >
        <p>
          A* search compares the fastest, cheapest and lowest-risk sea routes. Close a port or a
          lane and the route is planned again, with the change in time, cost and risk. Port and lane
          data is illustrative.
        </p>
        <p>
          <Link to="/demo" className="font-semibold text-accent hover:underline">
            Try it in the demo
          </Link>
        </p>
      </Section>
      <Section
        eyebrow="Chimera Copilot"
        title="An assistant that explains and never acts"
        visual={
          <Card className="p-5" aria-label="Illustration of a Copilot answer">
            <div className="flex items-center gap-2">
              <Bot size={18} className="text-accent" aria-hidden="true" />
              <span className="font-bold text-fg">Chimera Copilot</span>
              <Badge tone="info">Demonstration response</Badge>
            </div>
            <p className="mt-3 rounded-lg bg-surface-2 p-3 text-sm text-fg">
              I cannot approve documents. That is your decision. I can show where each value was
              found.
            </p>
          </Card>
        }
        flip
      >
        <p>
          The Copilot answers questions about your shipments and the news, with sources. It is
          read-only: it cannot approve, edit, close or delete anything. Signed-out visitors see
          written sample answers, clearly marked.
        </p>
      </Section>
      <section id="technology" className="scroll-mt-20 border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16 lg:py-20">
          <ScrollReveal className="mx-auto mb-8 max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">Technology</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-fg">How it fits together</h2>
          </ScrollReveal>
          <ArchitectureFlow />
        </div>
      </section>
      <Trust />
      <FinalCta signedIn={signedIn} />
    </>
  );
}
