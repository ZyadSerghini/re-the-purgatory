// Production server: serves the built client (npm run build) and the API.
import express from 'express'
import { fileURLToPath } from 'node:url'
import { createApi } from './api.ts'

const app = express()
app.use('/api', createApi({ debug: false }))
app.use(express.static(fileURLToPath(new URL('../dist', import.meta.url))))

const port = Number(process.env.PORT ?? 3000)
app.listen(port, () => console.log(`The Purgatory on http://localhost:${port}`))
