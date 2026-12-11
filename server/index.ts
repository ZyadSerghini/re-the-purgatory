// Production server: serves the built client (npm run build) and the API.
import express from 'express'
import { fileURLToPath } from 'node:url'
import { createApi } from './api.ts'

const dist = fileURLToPath(new URL('../dist', import.meta.url))
const app = express()
// The build copies public/ into dist/.
app.use('/api', createApi({ debug: false, publicDir: dist }))
app.use(express.static(dist))

const port = Number(process.env.PORT ?? 3000)
app.listen(port, () => console.log(`Re: The Purgatory on http://localhost:${port}`))
