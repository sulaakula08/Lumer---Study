// Loads the video scripts through Vite and writes every narrated line to scripts/narration.json
import { createServer } from 'vite'
import { writeFileSync } from 'node:fs'

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { VIDEOS } = await vite.ssrLoadModule('/src/video/index.ts')
await vite.close()
const lines = []
for (const v of VIDEOS) for (const s of v.scenes) for (const c of s.cues) lines.push(typeof c === 'string' ? c : c.say)
writeFileSync('scripts/narration.json', JSON.stringify([...new Set(lines)], null, 1))
console.log(lines.length, 'lines')
