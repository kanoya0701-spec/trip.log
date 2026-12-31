import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Converts Vite's production HTML script/link tags to classic non-CORS tags
 * and strips the root-only dev fallback redirect so `dist/index.html` works everywhere:
 * Firebase Hosting, local static servers (Live Server / python http.server),
 * AND direct `file://` double-click in Finder.
 */
function classicBundleHtmlPlugin(): Plugin {
  return {
    name: 'classic-bundle-html',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html) {
      return html
        .replace(/<script id="root-dev-fallback">[\s\S]*?<\/script>\s*/g, '')
        .replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/g, '<script defer src="$1"></script>')
        .replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/g, '<link rel="stylesheet" href="$1">');
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), classicBundleHtmlPlugin()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        format: 'iife',
        name: 'TabiLogApp',
        inlineDynamicImports: true,
      },
    },
  },
});
