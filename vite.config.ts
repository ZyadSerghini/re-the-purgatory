import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createApi } from './server/api.ts'

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        react(),
        {
            name: 'purgatory-api',
            configureServer(server) {
                server.middlewares.use(
                    '/api',
                    createApi({ debug: true, publicDir: server.config.publicDir })
                )
            },
        },
    ],
})
