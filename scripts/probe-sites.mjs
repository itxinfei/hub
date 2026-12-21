/**
 * 心飞系列双平台入口可达性巡检。
 *
 * 用法：node probe-sites.mjs [--json]
 * 清单：同目录 site-inventory.json（由本地脚本从 hub/sites.html 生成）
 * 退出码：全部可达 0；有失败 1。
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const inventory = JSON.parse(readFileSync(join(here, 'site-inventory.json'), 'utf-8'));
const asJson = process.argv.includes('--json');

const CONCURRENCY = 8;
const TIMEOUT_MS = 30000;
const RETRIES = 2;

async function probe(entry) {
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    const r = await probeOnce(entry);
    if (r.ok) return r;
    if (attempt < RETRIES) await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
    if (attempt === RETRIES) return r;
  }
}

async function probeOnce(entry) {
  const started = Date.now();
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    const res = await fetch(entry.url, {
      method: 'GET',
      redirect: 'follow',
      signal: ctrl.signal,
      headers: { 'user-agent': 'itxinfei-site-probe/1.0' },
    });
    clearTimeout(timer);
    let size = 0;
    try { size = Number(res.headers.get('content-length') || 0); } catch {}
    return { ...entry, ok: res.status >= 200 && res.status < 400, status: res.status, ms: Date.now() - started, size };
  } catch (e) {
    return { ...entry, ok: false, status: 0, ms: Date.now() - started, error: String(e?.name === 'AbortError' ? 'timeout' : e?.message || e) };
  }
}

const results = [];
let idx = 0;
async function worker() {
  while (idx < inventory.entries.length) {
    const i = idx++;
    results.push(await probe(inventory.entries[i]));
  }
}
await Promise.all(Array.from({ length: Math.min(CONCURRENCY, inventory.entries.length) }, worker));

const fails = results.filter(r => !r.ok).sort((a, b) => a.platform.localeCompare(b.platform) || a.path.localeCompare(b.path));
const byPlat = { cf: { total: 0, ok: 0 }, gh: { total: 0, ok: 0 } };
for (const r of results) { byPlat[r.platform].total++; if (r.ok) byPlat[r.platform].ok++; }
const slowest = [...results].sort((a, b) => b.ms - a.ms).slice(0, 5);

if (asJson) {
  console.log(JSON.stringify({ date: new Date().toISOString(), total: results.length, failed: fails.length, byPlat, fails }, null, 1));
} else {
  console.log(`入口巡检 ${new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' })}`);
  console.log(`总计 ${results.length}（CF ${byPlat.cf.ok}/${byPlat.cf.total}，GH Pages ${byPlat.gh.ok}/${byPlat.gh.total}），失败 ${fails.length}`);
  if (fails.length) {
    console.log('\n失败明细：');
    for (const f of fails) console.log(`  [${f.platform.toUpperCase()}] ${f.url} -> ${f.status || f.error} (${f.ms}ms)`);
  }
  console.log('\n最慢 5 个：');
  for (const s of slowest) console.log(`  ${s.ms}ms  [${s.platform.toUpperCase()}] ${s.url}`);
}
process.exit(fails.length ? 1 : 0);
