// E2E で章JSONを一覧するための最小の型（@types/node を入れずに済ませる）
declare module 'node:fs' {
  export function existsSync(path: URL): boolean;
  export function readFileSync(path: URL, encoding: 'utf8'): string;
  export function readdirSync(path: URL): string[];
}
