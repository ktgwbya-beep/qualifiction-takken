// 非公開プレビュー用のビルド。dist/ の JS と CSS を index.html に埋め込み、画像はそのまま添える。
// 埋め込むのは、プレビューの枠（サンドボックス）で別ファイルの JS が読めない場合に備えるため。
// 使い方: npm run build && node scripts/build-preview.mjs  → preview-dist/
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const src = 'dist';
const out = 'preview-dist';
if (!existsSync(join(src, 'index.html'))) throw new Error('先に npm run build を実行してください');
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

let html = readFileSync(join(src, 'index.html'), 'utf8');
// <script type="module" crossorigin src="./assets/x.js"></script> を中身に置き換える
html = html.replace(/<script type="module" crossorigin src="\.\/(assets\/[^"]+\.js)"><\/script>/, (_, p) => {
  const js = readFileSync(join(src, p), 'utf8').replaceAll('</script', '<\\/script');
  return `<script type="module">${js}</script>`;
});
html = html.replace(/<link rel="stylesheet" crossorigin href="\.\/(assets\/[^"]+\.css)">/, (_, p) => {
  return `<style>${readFileSync(join(src, p), 'utf8')}</style>`;
});
if (/src="\.\/assets|href="\.\/assets/.test(html)) throw new Error('埋め込めなかった資産があります');
writeFileSync(join(out, 'index.html'), html);
cpSync(join(src, 'images'), join(out, 'images'), { recursive: true });
console.log('preview-dist/ を作りました');
