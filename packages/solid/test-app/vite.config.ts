import { resolve } from 'path'
import inertia from '@inertiajs/vite'
import solid from '@solidjs/vite-plugin'
import { defineConfig } from 'vite'
import { solidFramework } from './solidFramework'

const isSSR = process.argv.includes('--ssr')

export default defineConfig({
  build: {
    minify: false,
    emptyOutDir: !isSSR,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        unified: resolve(__dirname, 'index-unified.html'),
        auto: resolve(__dirname, 'index-auto.html'),
      },
    },
  },
  resolve: {
    alias: {
      '@': __dirname,
    },
  },
  // `ssr: true` makes the client bundle hydratable, which the SSR specs need
  plugins: [inertia({ frameworks: solidFramework }), solid({ ssr: true })],
})
