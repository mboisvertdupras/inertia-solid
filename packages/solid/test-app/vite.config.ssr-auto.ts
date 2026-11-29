import inertia from '@inertiajs/vite'
import solid from '@solidjs/vite-plugin'
import { defineConfig } from 'vite'
import { solidFramework } from './solidFramework'

export default defineConfig({
  build: {
    minify: false,
    emptyOutDir: false,
  },
  resolve: {
    alias: {
      '@': __dirname,
    },
  },
  plugins: [
    inertia({
      frameworks: solidFramework,
      ssr: {
        port: 13722,
      },
    }),
    solid({ ssr: true }),
  ],
})
