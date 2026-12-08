import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import JavaScriptObfuscator from 'javascript-obfuscator'
import { createApi } from './server/api.ts'

// Scrambles the app's own chunks in the production build so the event and cosmetic logic is hard
// to read or patch. React and the other deps go in a separate `vendor` chunk (manualChunks below)
// that stays untouched, so the page stays fast. Dev builds (`apply: 'build'`) are left alone.
const obfuscator = {
    name: 'purgatory-obfuscate',
    apply: 'build',
    renderChunk(code: string, chunk: { fileName: string }) {
        if (chunk.fileName.includes('vendor')) return null
        const result = JavaScriptObfuscator.obfuscate(code, {
            compact: true,
            controlFlowFlattening: true,
            controlFlowFlatteningThreshold: 0.75,
            numbersToExpressions: true,
            simplify: true,
            renameGlobals: true,
            selfDefending: true,
            stringArray: true,
            stringArrayEncoding: ['base64'],
            stringArrayThreshold: 1,
            // The event rules (events.json) are a plain object keyed by event name; scramble the
            // keys too, or the names stay in plaintext. Only how keys are written changes, not
            // their runtime values, so lookups and the matching CSS class names still work.
            transformObjectKeys: true,
            splitStrings: true,
            splitStringsChunkLength: 6,
            // Freezes the page when its DevTools are open, so the logic can't be stepped through.
            debugProtection: true,
            debugProtectionInterval: 2000,
        })
        return { code: result.getObfuscatedCode(), map: null }
    },
} as const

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
        obfuscator,
    ],
    build: {
        rollupOptions: {
            output: {
                manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined),
            },
        },
    },
})
