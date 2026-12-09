#!/usr/bin/env node
// 書き込み後のフック（PostToolUse: Edit / Write）。src/data の JSON を変えたら、データ検証のテストを流す。
// 失敗したら、その出力を Claude に返して直させる（chapter-validator の観点を機械で確認する）。
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(process.env.CLAUDE_PROJECT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..', '..'));

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}
const filePath = input.tool_input?.file_path ?? input.tool_response?.filePath;
if (!filePath) process.exit(0);
const rel = relative(projectDir, resolve(projectDir, filePath)).split('\\').join('/');
if (!rel.startsWith('src/data/') || !rel.endsWith('.json')) process.exit(0);

// 章・問題・後日談のデータ検証（数秒で終わる範囲だけ）
const r = spawnSync(
  'npx',
  ['vitest', 'run', 'src/data', 'src/game/validateChapter.test.ts', 'src/game/validateQuestions.test.ts', '--reporter=dot'],
  { cwd: projectDir, encoding: 'utf8', timeout: 110_000 },
);
if (r.status === 0) process.exit(0);

const out = `${r.stdout ?? ''}\n${r.stderr ?? ''}`.replace(/\x1b\[[0-9;]*m/g, '');
const tail = out.trim().split('\n').slice(-60).join('\n');
process.stdout.write(
  JSON.stringify({
    decision: 'block',
    reason: `${rel} を変えたあと、データ検証のテストが失敗しました。直してから進めてください。\n${tail}`,
  }),
);
process.exit(0);
