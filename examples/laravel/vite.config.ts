import solid from '@solidjs/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import laravel from 'laravel-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    laravel({ input: 'resources/js/app.tsx', ssr: 'resources/js/ssr.tsx', refresh: true }),
    solid({ ssr: true }),
    tailwindcss(),
  ],
})
