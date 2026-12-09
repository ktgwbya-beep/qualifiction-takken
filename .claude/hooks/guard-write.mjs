#!/usr/bin/env node
// 書き込み前のフック（PreToolUse: Edit / Write / NotebookEdit）。CLAUDE.md の禁止事項を機械で止める。
// 1. プロジェクトフォルダの外への書き込み → 人間に確認（ハードストップ）。セッション用の一時フォルダは除く
// 2. 秘密情報のファイル（.env、鍵、認証情報）への書き込み → 拒否
// 3. src/data に「合格保証」等の効果を保証する表現を書き込む → 拒否
import { readFileSync } from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectDir = resolve(process.env.CLAUDE_PROJECT_DIR || join(dirname(fileURLToPath(import.meta.url)), '..', '..'));

function decide(permissionDecision, reason) {
  process.stdout.write(
    JSON.stringify({
      hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason: reason },
    }),
  );
  process.exit(0);
}

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0); // 読めない入力では邪魔をしない
}
const toolInput = input.tool_input ?? {};
const filePath = toolInput.file_path ?? toolInput.notebook_path;
if (!filePath) process.exit(0);

const abs = resolve(projectDir, filePath);
const rel = relative(projectDir, abs);
const inside = rel !== '' && !rel.startsWith('..') && !isAbsolute(rel);

// 1. プロジェクトの外
if (!inside) {
  const scratch = abs.startsWith('/tmp/claude-') || abs.includes(`${sep}.claude${sep}projects${sep}`);
  if (!scratch) decide('ask', `プロジェクトフォルダの外（${abs}）への書き込みです。CLAUDE.md のハードストップのため確認してください。`);
  process.exit(0);
}

// 2. 秘密情報のファイル
const name = basename(abs);
const secret =
  (/^\.env(\..+)?$/.test(name) && name !== '.env.example') ||
  /\.(pem|key|p12|pfx)$/i.test(name) ||
  /^(credentials|secrets?)(\..+)?\.json$/i.test(name) ||
  name === 'settings.local.json';
if (secret) decide('deny', `${rel} は秘密情報を置くファイルです。秘密情報はリポジトリに書かない（CLAUDE.md 禁止事項）。`);

// 3. src/data の禁止表現
if (rel.split(sep).slice(0, 2).join('/') === 'src/data') {
  const text = [toolInput.content, toolInput.new_string, ...(toolInput.edits ?? []).map((e) => e.new_string)]
    .filter((t) => typeof t === 'string')
    .join('\n');
  let phrases = [];
  try {
    phrases = JSON.parse(readFileSync(join(projectDir, 'src/data/forbidden-phrases.json'), 'utf8'));
  } catch {
    // 一覧が読めなくても書き込みは止めない（テストで検出する）
  }
  const hit = rel.endsWith('forbidden-phrases.json') ? [] : phrases.filter((p) => text.includes(p));
  if (hit.length > 0) {
    decide('deny', `効果を保証する表現（${hit.join('、')}）は使えません（CLAUDE.md 禁止事項）。言い換えてください。`);
  }
}
process.exit(0);
