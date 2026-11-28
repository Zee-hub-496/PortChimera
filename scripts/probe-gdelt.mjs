// Manual check that GDELT answers from this machine, and how fast. Not part of the test suite.
// Run: npm run probe:gdelt   (takes about 20 seconds; GDELT allows one request per 5 seconds)
// Set PROBE_IPV4=1 to try IPv4 addresses first (PowerShell: $env:PROBE_IPV4 = "1").
// Prints only the status, time, size and the start of the answer. It sends no secrets.
import dns from 'node:dns';
import { GDELT_TOPIC_QUERIES, buildGdeltUrl } from '../packages/core/src/v2.ts';

// Some networks have a broken IPv6 route, which makes the first connection attempt wait for a
// timeout before falling back to IPv4.
if (process.env.PROBE_IPV4 === '1') dns.setDefaultResultOrder('ipv4first');
console.log(`address order: ${dns.getDefaultResultOrder()}, node ${process.version}`);

const GAP_MS = 5300;
const TIMEOUT_MS = 40_000;
let first = true;

for (const [i, query] of GDELT_TOPIC_QUERIES.entries()) {
  if (!first) await new Promise((r) => setTimeout(r, GAP_MS));
  first = false;
  const started = Date.now();
  try {
    const res = await fetch(buildGdeltUrl(query), {
      headers: { accept: 'application/json', 'user-agent': 'PortChimera/2.0 (probe)' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = await res.text();
    let articles = 'not JSON';
    try {
      const json = JSON.parse(body);
      articles = Array.isArray(json.articles)
        ? `${json.articles.length} articles`
        : 'JSON without articles';
    } catch {
      // The start of the body is printed below.
    }
    console.log(
      `query ${i + 1}: HTTP ${res.status} in ${Date.now() - started} ms, ${body.length} bytes, ${articles}`,
    );
    if (articles === 'not JSON')
      console.log(`  body starts: ${body.slice(0, 160).replace(/\s+/g, ' ')}`);
  } catch (err) {
    const cause = err?.cause?.code ?? err?.cause?.message ?? '';
    console.log(
      `query ${i + 1}: FAILED after ${Date.now() - started} ms (${err?.name ?? 'Error'}: ${err?.message ?? err}${cause ? `, cause: ${cause}` : ''})`,
    );
  }
}
