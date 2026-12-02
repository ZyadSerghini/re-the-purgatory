import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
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
                    createApi({
                        debug: true,
                        publicDir: server.config.publicDir,
                        eventRulesFile: fileURLToPath(
                            new URL('./src/scenes/scene2/events.json', import.meta.url)
                        ),
                    })
                )
            },
        },
    ],
})
