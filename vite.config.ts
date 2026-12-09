import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // 相対パスで出力する（どこに置いても動く。非公開プレビューのページでも画像が読める）
  base: './',
  plugins: [react()],
});
