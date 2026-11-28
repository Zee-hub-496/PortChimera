// Reads docs/TRACKER.md and prints (or writes) progress bars.
//
//   node scripts/progress.mjs           print the bars
//   node scripts/progress.mjs --next    print the next item on the critical path
//   node scripts/progress.mjs --write   update the progress block in docs/TRACKER.md and README.md
//
// Item marks in the tracker:  [x] done   [~] partly done (counts half)   [ ] open
//                             [-] dropped or deliberately not planned (left out of the percentage)
// An item may start with (owner) or (agent) to say who has to do it.
// No dependencies, so it also runs in a sandbox that cannot install packages.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const START = '<!-- progress:start -->';
export const END = '<!-- progress:end -->';
const ITEM = /^- \[( |x|~|-)\] (?:\((owner|agent)\) )?(.*)$/;
const WIDTH = 20;

/** Sections are "## " headings; items are the checklist lines under them. */
export function parseTracker(text) {
  const sections = [];
  let current = null;
  for (const line of text.split(/\r?\n/)) {
    const h = /^## (.+)$/.exec(line);
    if (h) {
      current = { title: h[1].trim(), items: [] };
      sections.push(current);
      continue;
    }
    const m = ITEM.exec(line);
    if (m && current) current.items.push({ mark: m[1], who: m[2] ?? null, text: m[3].trim() });
  }
  return sections.filter((s) => s.items.length > 0);
}

export function score(items) {
  const count = (mark) => items.filter((i) => i.mark === mark).length;
  const done = count('x');
  const partly = count('~');
  const open = count(' ');
  const dropped = count('-');
  const counted = done + partly + open;
  const percent = counted === 0 ? 100 : Math.round(((done + partly * 0.5) / counted) * 100);
  return { done, partly, open, dropped, percent };
}

export function bar(percent, width = WIDTH) {
  const filled = Math.round((Math.min(100, Math.max(0, percent)) / 100) * width);
  return '█'.repeat(filled) + '░'.repeat(width - filled);
}

/** The text block shown in the README and the tracker. A code block, so formatters leave it alone. */
export function renderProgress(sections) {
  const all = sections.flatMap((s) => s.items);
  const total = score(all);
  const name = (s) => s.title.replace(/\s+\(.*$/, '');
  const width = Math.max(...sections.map((s) => name(s).length), 'Overall'.length);
  const row = (label, sc) =>
    `${label.padEnd(width)}  ${bar(sc.percent)} ${String(sc.percent).padStart(3)}%  ` +
    `done ${sc.done}, partly ${sc.partly}, open ${sc.open}` +
    (sc.dropped ? `, not planned ${sc.dropped}` : '');
  const lines = [row('Overall', total), ''];
  for (const s of sections) lines.push(row(name(s), score(s.items)));
  return ['```text', ...lines.map((l) => l.trimEnd()), '```'].join('\n');
}

/** First item of the critical-path section that is not done and not dropped. */
export function nextItem(sections) {
  const path = sections.find((s) => /critical path/i.test(s.title));
  if (!path) return null;
  const item = path.items.find((i) => i.mark === ' ' || i.mark === '~');
  return item ? { section: path.title, item } : null;
}

/** Replaces what is between the progress markers. Returns null when the markers are missing. */
export function replaceBlock(text, block) {
  const a = text.indexOf(START);
  const b = text.indexOf(END);
  if (a < 0 || b < a) return null;
  // Blank lines around the block keep Prettier from rewriting the files afterwards.
  return `${text.slice(0, a + START.length)}\n\n${block}\n\n${text.slice(b)}`;
}

function main(argv) {
  const trackerUrl = new URL('../docs/TRACKER.md', import.meta.url);
  const tracker = readFileSync(trackerUrl, 'utf8');
  const sections = parseTracker(tracker);

  if (argv.includes('--next')) {
    const next = nextItem(sections);
    if (!next) return console.log('Nothing left on the critical path.');
    const who = next.item.who ? `(${next.item.who}) ` : '';
    console.log(`NEXT: ${who}${next.item.text}`);
    console.log(next.item.mark === '~' ? 'This item is partly done.' : 'This item is not started.');
    return undefined;
  }

  const block = renderProgress(sections);
  if (!argv.includes('--write')) return console.log(block.replace(/^```text\n|\n```$/g, ''));

  for (const file of ['../docs/TRACKER.md', '../README.md']) {
    const url = new URL(file, import.meta.url);
    const updated = replaceBlock(readFileSync(url, 'utf8'), block);
    if (updated === null) console.log(`Skipped ${file}: progress markers not found.`);
    else {
      writeFileSync(url, updated);
      console.log(`Updated ${file}`);
    }
  }
  return undefined;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2));
