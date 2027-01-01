import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Converts Vite's production HTML script/link tags to classic non-CORS tags
 * and strips the root-only static fallback loader so `dist/index.html` works everywhere:
 * GitHub Pages, Firebase Hosting, local static servers, AND direct `file://` open.
 */
function classicBundleHtmlPlugin(): Plugin {
  return {
    name: 'classic-bundle-html',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml(html) {
      return html
        .replace(/<script id="static-host-loader">[\s\S]*?<\/script>\s*/g, '')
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
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        format: 'iife',
        name: 'TabiLogApp',
        inlineDynamicImports: true,
        entryFileNames: 'assets/app.js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]',
      },
    },
  },
});
