// FLUX.1-schnell（Apache-2.0）の公開 Space を Gradio のキュー API で呼び、画像を保存する
// 使い方: node flux.mjs <出力パス> <幅> <高さ> <seed> <prompt>
import { writeFileSync } from 'node:fs';
const [out, w, h, seed, prompt] = process.argv.slice(2);
const B = 'https://black-forest-labs-flux-1-schnell.hf.space/gradio_api';

async function once() {
  const session_hash = Math.random().toString(36).slice(2);
  const join = await fetch(`${B}/queue/join`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ data: [prompt, Number(seed), false, Number(w), Number(h), 4], fn_index: 2, session_hash }),
  });
  if (!join.ok) throw new Error('join ' + join.status);
  const text = await (await fetch(`${B}/queue/data?session_hash=${session_hash}`)).text();
  const msgs = text.split('\n').filter((l) => l.startsWith('data: ')).map((l) => JSON.parse(l.slice(6)));
  const done = msgs.find((m) => m.msg === 'process_completed');
  if (!done?.success) throw new Error('failed: ' + JSON.stringify(done ?? msgs.at(-1)).slice(0, 300));
  const url = done.output.data[0].url;
  const res = await fetch(url);
  const img = Buffer.from(await res.arrayBuffer());
  if (!res.ok || img.length < 5000) throw new Error('bad image ' + res.status + ' ' + img.toString('utf8', 0, 120));
  writeFileSync(out, img);
  console.log('saved', out, img.length);
}

for (let attempt = 1; ; attempt++) {
  try { await once(); break; }
  catch (e) {
    if (attempt >= 6) throw e;
    console.error('retry', attempt, String(e).slice(0, 200));
    await new Promise((r) => setTimeout(r, 45000 * attempt));
  }
}
