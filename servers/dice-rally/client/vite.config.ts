import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_NET=p2p: GitHub Pages용 정적 버전(선생님 브라우저가 호스트, PeerJS로 연결)
// 그 외: Node 서버(socket.io)용 버전
const isP2P = process.env.VITE_NET === 'p2p';

// 서버 버전은 /play/ABCD 같은 경로에서도 images/... 상대 경로가 루트 기준이 되도록 <base href="/">를 넣습니다.
const serverBaseTag: Plugin = {
  name: 'server-base-tag',
  transformIndexHtml: (html) => html.replace('<head>', '<head>\n    <base href="/" />'),
};

export default defineConfig({
  plugins: isP2P ? [react()] : [react(), serverBaseTag],
  base: isP2P ? './' : '/',
  build: isP2P
    ? {
        outDir: '../../../games/dice-rally',
        emptyOutDir: true,
        assetsDir: 'assets',
        // Pages 빌드 검증은 모든 .js를 일반 스크립트로 검사하므로 ES 모듈 문법 없이 묶습니다.
        rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
      }
    : undefined,
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
      },
      '/api': {
        target: 'http://localhost:3001',
      },
    },
  },
});
