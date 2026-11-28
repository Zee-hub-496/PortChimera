import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  END,
  START,
  bar,
  nextItem,
  parseTracker,
  renderProgress,
  replaceBlock,
  score,
} from '../progress.mjs';

const SAMPLE = `# Tracker

## A. Critical path (in order)

- [x] (owner) First thing
- [~] (agent) Second thing
- [ ] (owner) Third thing
- [-] Not planned thing

## B. Other

- [x] One
- [ ] Two
text that is not an item
- [x] Three
`;

describe('parseTracker', () => {
  it('reads sections, marks, owners and text', () => {
    const s = parseTracker(SAMPLE);
    assert.deepEqual(
      s.map((x) => [x.title, x.items.length]),
      [
        ['A. Critical path (in order)', 4],
        ['B. Other', 3],
      ],
    );
    assert.deepEqual(s[0].items[0], { mark: 'x', who: 'owner', text: 'First thing' });
    assert.deepEqual(s[0].items[3], { mark: '-', who: null, text: 'Not planned thing' });
  });

  it('ignores headings with no items and lines that are not items', () => {
    assert.deepEqual(parseTracker('## Empty\n\nnothing\n- not a checklist item\n'), []);
  });
});

describe('score and bar', () => {
  it('counts partly done as half and leaves dropped items out', () => {
    const [a] = parseTracker(SAMPLE);
    assert.deepEqual(score(a.items), { done: 1, partly: 1, open: 1, dropped: 1, percent: 50 });
  });

  it('is 100 percent when nothing is counted and never goes outside 0 to 100', () => {
    assert.equal(score([]).percent, 100);
    assert.equal(score([{ mark: '-', who: null, text: 'x' }]).percent, 100);
    assert.equal(bar(0), '░'.repeat(20));
    assert.equal(bar(100), '█'.repeat(20));
    assert.equal(bar(50), '█'.repeat(10) + '░'.repeat(10));
    assert.equal(bar(-5), '░'.repeat(20));
    assert.equal(bar(500), '█'.repeat(20));
  });
});

describe('nextItem', () => {
  it('is the first critical-path item that is not done, and says who', () => {
    const next = nextItem(parseTracker(SAMPLE));
    assert.equal(next.item.text, 'Second thing');
    assert.equal(next.item.who, 'agent');
  });

  it('is null when the critical path is finished', () => {
    assert.equal(nextItem(parseTracker('## A. Critical path\n\n- [x] a\n- [-] b\n')), null);
    assert.equal(nextItem(parseTracker('## Other\n\n- [ ] a\n')), null);
  });
});

describe('replaceBlock and renderProgress', () => {
  it('replaces only what is between the markers', () => {
    const text = `before\n${START}\nold\n${END}\nafter`;
    assert.equal(replaceBlock(text, 'NEW'), `before\n${START}\n\nNEW\n\n${END}\nafter`);
    assert.equal(replaceBlock('no markers', 'NEW'), null);
  });

  it('shows an overall line and one line per section, in a code block', () => {
    const out = renderProgress(parseTracker(SAMPLE));
    assert.match(out, /^```text\nOverall/);
    assert.match(out, /A\. Critical path/);
    assert.match(out, /B\. Other/);
    assert.match(out, /67%/); // section B: two of three done
    assert.match(out, /not planned 1/);
  });
});

describe('the real tracker', () => {
  const tracker = readFileSync(new URL('../../docs/TRACKER.md', import.meta.url), 'utf8');
  const readme = readFileSync(new URL('../../README.md', import.meta.url), 'utf8');

  it('has a critical path and every item has a valid mark', () => {
    const sections = parseTracker(tracker);
    assert.ok(sections.length >= 5);
    assert.ok(sections.some((s) => /critical path/i.test(s.title)));
    const lines = tracker.split(/\r?\n/).filter((l) => /^- \[.\]/.test(l));
    assert.ok(
      lines.every((l) => /^- \[( |x|~|-)\] /.test(l)),
      'every checklist line uses [ ], [x], [~] or [-]',
    );
  });

  it('shows the numbers the checklist gives in the tracker (run: node scripts/progress.mjs --write)', () => {
    const expected = renderProgress(parseTracker(tracker));
    const a = tracker.indexOf(START);
    const b = tracker.indexOf(END);
    assert.ok(a >= 0 && b > a, 'docs/TRACKER.md has the progress markers');
    assert.equal(
      tracker.slice(a + START.length, b).trim(),
      expected,
      'the progress block in docs/TRACKER.md is out of date',
    );
  });

  it('keeps progress numbers out of the README, which describes one product', () => {
    assert.ok(!readme.includes(START), 'no progress block in the README');
    assert.doesNotMatch(readme, /^#+ .*progress/im, 'no Progress heading in the README');
    assert.doesNotMatch(readme, /\b\d+%/, 'no percentages in the README');
  });
});
