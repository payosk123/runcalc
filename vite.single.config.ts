/**
 * 더블클릭(file://)으로 바로 열 수 있는 단일 HTML 빌드.
 * JS·CSS·아이콘을 모두 HTML 하나에 넣고, file://에서 동작하지 않는 서비스워커(PWA)는 뺀다.
 *   npm run build:html → dist-single/index.html
 */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

const iconSvg = readFileSync(new URL('./public/icon.svg', import.meta.url), 'utf8')
const iconData = `data:image/svg+xml,${encodeURIComponent(iconSvg)}`

export default defineConfig({
  base: './',
  publicDir: false,
  plugins: [
    react(),
    tailwindcss(),
    viteSingleFile(),
    {
      name: 'inline-icons',
      transformIndexHtml: (html) =>
        html
          .replace('href="./icon.svg"', `href="${iconData}"`)
          .replace(/\s*<link rel="apple-touch-icon"[^>]*>/, ''),
    },
  ],
  build: { outDir: 'dist-single', assetsInlineLimit: 100_000_000 },
})
