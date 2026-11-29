import solid from '@solidjs/vite-plugin'
import laravel from 'laravel-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [laravel({ input: 'resources/js/app.tsx', refresh: true }), solid()],
})
