import solid from '@solidjs/vite-plugin'
import tailwindcss from '@tailwindcss/vite'
import laravel from 'laravel-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  plugins: [
    // The Rust server serves HTTP, and Cargo and the app write to target/ and storage/.
    laravel({ input: 'resources/js/app.tsx', refresh: ['resources/views/**'], detectTls: false }),
    solid(),
    tailwindcss(),
  ],
  server: { watch: { ignored: ['**/storage/**', '**/target/**'] } },
})
