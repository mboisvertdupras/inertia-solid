import solid from '@solidjs/vite-plugin'
import laravel from 'laravel-vite-plugin'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    // The Rust server serves HTTP, and Cargo and the app write to target/ and storage/.
    laravel({ input: 'resources/js/app.tsx', refresh: ['resources/views/**'], detectTls: false }),
    solid(),
  ],
  server: { watch: { ignored: ['**/storage/**', '**/target/**'] } },
})
