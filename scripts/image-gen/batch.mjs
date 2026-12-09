// prompts.json から背景と立ち絵をまとめて生成する（既にあるファイルは飛ばす）
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const P = JSON.parse(readFileSync(new URL('./prompts.json', import.meta.url), 'utf8'));
mkdirSync('raw', { recursive: true });
const jobs = [];
for (const [id, b] of Object.entries(P.backgrounds))
  jobs.push([`raw/bg-${id}.webp`, 576, 1024, b.seed, `${P.style_bg}, ${b.desc}`]);
for (const [id, c] of Object.entries(P.characters))
  for (const [ex, e] of Object.entries(P.expressions))
    jobs.push([`raw/ch-${id}-${ex}.webp`, 768, 1024, c.seed, `${P.style_char}, ${c.desc}, ${e}`]);
for (const j of jobs) {
  if (existsSync(j[0])) continue;
  try { execFileSync('node', [new URL('./flux.mjs', import.meta.url).pathname, ...j.map(String)], { stdio: 'inherit' }); }
  catch { console.error('FAILED', j[0]); }
}
console.log('done');
