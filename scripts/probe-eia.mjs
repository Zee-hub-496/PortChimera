// Manual check that the EIA API answers with this key, and what it answers. Not part of the tests.
// Run: npm run probe:eia
// The key is read from the EIA_API_KEY environment variable, or from apps/api/.env. It is never
// printed: any place it appears in an answer is replaced with ***.
import { readFileSync } from 'node:fs';
import { buildEiaUrl } from '../packages/core/src/v2.ts';

function readKey() {
  if (process.env.EIA_API_KEY) return process.env.EIA_API_KEY.trim();
  try {
    const text = readFileSync(new URL('../apps/api/.env', import.meta.url), 'utf8');
    const line = text.split(/\r?\n/).find((l) => l.startsWith('EIA_API_KEY='));
    return line
      ? line
          .slice('EIA_API_KEY='.length)
          .trim()
          .replace(/^["']|["']$/g, '')
      : '';
  } catch {
    return '';
  }
}

const key = readKey();
if (!key) {
  console.log(
    'No key found. Set EIA_API_KEY in apps/api/.env (one line: EIA_API_KEY=yourkey) and run again.',
  );
  process.exit(1);
}
console.log(`key found: ${key.length} characters (not shown)`);

// EIA keys are normally 40 letters and digits. Say what looks wrong without printing the key.
const odd = key.replace(/[A-Za-z0-9]/g, '');
if (key.length !== 40) {
  console.log(`WARNING: EIA keys are normally 40 characters, this one has ${key.length}.`);
}
if (odd.length > 0) {
  console.log(
    `WARNING: the key contains ${odd.length} character(s) that are not letters or digits (spaces, quotes, # or other text). Open apps/api/.env and make the line exactly EIA_API_KEY= followed by the key and nothing else.`,
  );
}
if (/^["']|["']$/.test(key)) console.log('WARNING: the key starts or ends with a quote mark.');

const redact = (text) => text.split(key).join('***');

// Two spellings of the same request, to see which one EIA accepts.
const variants = [
  ['documented form  data[0]=value', buildEiaUrl('RBRTE', 5)],
  [
    'older form       data[]=value',
    buildEiaUrl('RBRTE', 5).replace('data%5B0%5D=value', 'data%5B%5D=value'),
  ],
];

for (const [label, base] of variants) {
  const url = `${base}&api_key=${encodeURIComponent(key)}`;
  const started = Date.now();
  try {
    const res = await fetch(url, {
      headers: { accept: 'application/json', 'user-agent': 'PortChimera/2.0 (probe)' },
      signal: AbortSignal.timeout(40_000),
    });
    const body = await res.text();
    let summary = 'not JSON';
    try {
      const json = JSON.parse(body);
      const rows = json?.response?.data;
      summary = Array.isArray(rows)
        ? `${rows.length} rows, first: ${redact(JSON.stringify(rows[0] ?? null))}`
        : `JSON with keys [${Object.keys(json).join(', ')}]`;
      if (json?.error) {
        const text = typeof json.error === 'string' ? json.error : JSON.stringify(json.error);
        summary += `, error: ${redact(text).slice(0, 200)}`;
      }
    } catch {
      summary += `, starts: ${redact(body.slice(0, 200)).replace(/\s+/g, ' ')}`;
    }
    console.log(
      `${label}: HTTP ${res.status} in ${Date.now() - started} ms, ${body.length} bytes, ${summary}`,
    );
  } catch (err) {
    const cause = err?.cause?.code ?? err?.cause?.message ?? '';
    console.log(
      `${label}: FAILED after ${Date.now() - started} ms (${err?.name}: ${redact(String(err?.message))}${cause ? `, cause: ${cause}` : ''})`,
    );
  }
}
