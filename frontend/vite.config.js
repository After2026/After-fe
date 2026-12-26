import { defineConfig } from 'vite';

// 서버 모드에서 화면과 API를 같은 주소로 씁니다. 로그인 쿠키가 그대로 오갑니다.
const proxy = { '/api': process.env.API_TARGET ?? 'http://localhost:8000' };

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  server: { proxy },
  preview: { proxy },
});
