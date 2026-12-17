import { AnimatePresence, motion } from 'framer-motion'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cueCap, cueSay, type VideoLesson } from './types'
import { W, H } from './kit'

/* Narrated "video" player: scenes are live SVG animations, narration is the browser's
   speech synthesis (Russian voice), captions follow each line. No video files needed. */

const RATES = [0.85, 1, 1.15, 1.3]
const VOICE_KEY = 'lumen.voice'

function rankVoice(v: SpeechSynthesisVoice) {
  let s = 0
  if (/natural/i.test(v.name)) s += 5
  if (/online/i.test(v.name)) s += 2
  if (/google/i.test(v.name)) s += 3
  if (/svetlana|dariya|ekaterina|milena/i.test(v.name)) s += 1
  return s
}

function useRuVoices() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const load = () => {
      const ru = speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('ru'))
      ru.sort((a, b) => rankVoice(b) - rankVoice(a))
      setVoices(ru)
    }
    load()
    speechSynthesis.addEventListener('voiceschanged', load)
    return () => speechSynthesis.removeEventListener('voiceschanged', load)
  }, [])
  return voices
}

/* Studio narration: every line pre-recorded with a neural voice (scripts/make-voice.py). */
type Studio = Record<string, { f: string; ms: number }>
let studioCache: Promise<Studio | null> | null = null
const loadStudio = () =>
  (studioCache ??= fetch(`${import.meta.env.BASE_URL}voice/manifest.json`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => (j?.lines as Studio) ?? null)
    .catch(() => null))
/** FNV-1a over UTF-8 — must match scripts/make-voice.py */
export const fnv = (text: string) => {
  let h = 0x811c9dc5
  for (const b of new TextEncoder().encode(text)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0 }
  return h.toString(16).padStart(8, '0')
}
const STUDIO = 'studio'

const est = (text: string, rate: number) => (text.length / (13 * rate)) * 1000 + 450
const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export default function Player({ video, color, onDone }: { video: VideoLesson; color: string; onDone?: () => void }) {
  const flat = useMemo(() => video.scenes.flatMap((s, si) => s.cues.map((c, ci) => ({ si, ci, say: cueSay(c), cap: cueCap(c) }))), [video])
  const voices = useRuVoices()
  const [voiceName, setVoiceName] = useState<string>(() => {
    try { return localStorage.getItem(VOICE_KEY) ?? '' } catch { return '' }
  })
  const browserVoice = voices.find((v) => v.name === voiceName)
  const voice = browserVoice ?? voices[0]
  const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window
  const [muted, setMuted] = useState(false)
  const [studio, setStudio] = useState<Studio | null>(null)
  useEffect(() => { loadStudio().then(setStudio) }, [])
  const studioOk = !!studio && flat.every((c) => studio[fnv(c.say)])
  const mode: 'studio' | 'tts' | 'silent' = muted ? 'silent' : studioOk && !browserVoice ? 'studio' : canSpeak && voice ? 'tts' : 'silent'
  const audio = useRef<HTMLAudioElement | null>(null)

  const [rate, setRate] = useState(1)
  const [idx, setIdx] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [ended, setEnded] = useState(false)
  const [caps, setCaps] = useState(true)
  const [t, setT] = useState(0)
  const [full, setFull] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const durs = useMemo(() => flat.map((c) => (mode === 'studio' && studio ? studio[fnv(c.say)].ms / rate + 380 : est(c.say, rate))), [flat, rate, mode, studio])
  const total = durs.reduce((a, b) => a + b, 0)
  const before = durs.slice(0, idx).reduce((a, b) => a + b, 0)

  // run token: every (re)start of a cue bumps it; stale callbacks compare and bail out
  const run = useRef(0)
  const startAt = useRef(0)
  const spokenDone = useRef(false)

  const stopSpeech = () => {
    if (canSpeak) speechSynthesis.cancel()
    audio.current?.pause()
  }

  const advance = useCallback((from: number, token: number) => {
    if (token !== run.current) return
    if (from + 1 >= flat.length) {
      setPlaying(false); setEnded(true); setT(1); onDone?.()
      return
    }
    setIdx(from + 1)
  }, [flat.length, onDone])

  // play current cue whenever idx/playing changes
  useEffect(() => {
    if (!playing) return
    const token = ++run.current
    startAt.current = performance.now()
    spokenDone.current = false
    const dur = durs[idx]
    let gapTimer = 0
    let safety = 0

    const finish = () => {
      if (token !== run.current || spokenDone.current) return
      spokenDone.current = true
      // let the animation for this line settle before moving on
      const spent = performance.now() - startAt.current
      // speech that ends far too early (blocked audio, missing voice) → keep the line up for its estimated time
      const left = spent < dur * 0.45 ? dur - spent : Math.min(700, Math.max(250, (dur - spent) * 0.35))
      gapTimer = window.setTimeout(() => advance(idx, token), left)
    }

    if (mode === 'studio' && studio) {
      stopSpeech()
      const a = (audio.current ??= new Audio())
      a.src = `${import.meta.env.BASE_URL}voice/${studio[fnv(flat[idx].say)].f}.mp3`
      a.playbackRate = rate
      a.onended = finish
      a.onerror = finish
      a.play().catch(finish)
      safety = window.setTimeout(finish, dur * 1.6 + 3000)
      // warm the cache for the next line
      const nx = flat[idx + 1]
      if (nx) fetch(`${import.meta.env.BASE_URL}voice/${studio[fnv(nx.say)].f}.mp3`).catch(() => {})
    } else if (mode === 'tts') {
      stopSpeech()
      const u = new SpeechSynthesisUtterance(flat[idx].say)
      u.lang = 'ru-RU'
      if (voice) u.voice = voice
      u.rate = rate * 0.98
      u.pitch = 1.02
      u.onend = finish
      u.onerror = finish
      // Chrome occasionally drops onend: fall back to a generous estimate
      safety = window.setTimeout(finish, dur * 2.2 + 2500)
      speechSynthesis.speak(u)
    } else {
      safety = window.setTimeout(finish, dur)
    }

    let raf = 0
    const tick = () => {
      if (token !== run.current) return
      setT(Math.min(1, (performance.now() - startAt.current) / dur))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(gapTimer)
      clearTimeout(safety)
    }
  }, [idx, playing, mode, voice, rate, studio]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => { run.current++; stopSpeech() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const play = () => {
    if (ended) { setIdx(0); setEnded(false) }
    setStarted(true)
    setPlaying(true)
  }
  const pause = () => { run.current++; stopSpeech(); setPlaying(false) }
  const seek = (i: number) => {
    run.current++
    stopSpeech()
    setEnded(false)
    setT(0)
    setIdx(Math.max(0, Math.min(flat.length - 1, i)))
    setStarted(true)
  }
  const toScene = (si: number) => seek(flat.findIndex((c) => c.si === si))

  // keyboard
  useEffect(() => {
    const el = box.current
    if (!el) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'SELECT') return
      if (e.code === 'Space' || e.key === 'k') { e.preventDefault(); playing ? pause() : play() }
      else if (e.key === 'ArrowRight') { e.preventDefault(); seek(idx + 1) }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); seek(idx - 1) }
      else if (e.key === 'f') toggleFull()
      else if (e.key === 'c') setCaps((v) => !v)
    }
    el.addEventListener('keydown', onKey)
    return () => el.removeEventListener('keydown', onKey)
  })

  useEffect(() => {
    const onFs = () => setFull(document.fullscreenElement === box.current)
    document.addEventListener('fullscreenchange', onFs)
    return () => document.removeEventListener('fullscreenchange', onFs)
  }, [])
  const toggleFull = () => {
    if (document.fullscreenElement) document.exitFullscreen()
    else box.current?.requestFullscreen?.()
  }

  const cur = flat[idx]
  const scene = video.scenes[cur.si]
  const Visual = scene.Visual
  const elapsed = before + (ended ? durs[idx] : durs[idx] * t)

  // chapter segments for the progress bar
  const segs = video.scenes.map((s, si) => {
    const first = flat.findIndex((c) => c.si === si)
    const len = s.cues.reduce((a, _c, ci) => a + durs[first + ci], 0)
    const start = durs.slice(0, first).reduce((a, b) => a + b, 0)
    return { si, start, len, title: s.title }
  })

  return (
    <div
      ref={box}
      tabIndex={0}
      className={`group relative select-none overflow-hidden rounded-lg border border-line bg-[var(--c-panel)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${full ? 'flex h-full flex-col justify-center rounded-none border-0' : ''}`}
      style={{ ['--accent' as string]: color }}
    >
      {/* stage */}
      <div className={`relative w-full ${full ? 'mx-auto max-h-[calc(100vh-150px)] max-w-[calc((100vh-150px)*16/9)]' : ''}`} style={{ aspectRatio: '16 / 9' }}>
        <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" role="img" aria-label={`${scene.title}. ${cur.cap}`}>
          <defs>
            <pattern id="vgrid" width="25" height="25" patternUnits="userSpaceOnUse">
              <path d="M25 0H0V25" fill="none" stroke="var(--c-grid)" strokeWidth="0.6" />
            </pattern>
            <radialGradient id="vglow" cx="50%" cy="40%" r="75%">
              <stop offset="0" stopColor={color} stopOpacity="0.07" />
              <stop offset="1" stopColor={color} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={W} height={H} fill="url(#vgrid)" opacity={0.6} />
          <rect width={W} height={H} fill="url(#vglow)" />
          <AnimatePresence mode="wait">
            <motion.g key={cur.si} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
              <Visual cue={cur.ci} t={ended ? 1 : t} />
            </motion.g>
          </AnimatePresence>
        </svg>

        {/* scene tag */}
        <div className="ui pointer-events-none absolute left-3 top-3 rounded bg-[color-mix(in_oklab,var(--c-bg)_80%,transparent)] px-2 py-1 text-xs text-muted backdrop-blur">
          {cur.si + 1}/{video.scenes.length} · {scene.title}
        </div>

        {/* captions */}
        <AnimatePresence mode="wait">
          {caps && started && (
            <motion.div
              key={idx}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4"
            >
              <div className="max-w-[90%] rounded-md bg-[color-mix(in_oklab,#000_72%,transparent)] px-3 py-1.5 text-center text-[clamp(13px,1.8vw,19px)] leading-snug text-white">
                {cur.cap}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* start / replay overlay */}
        <AnimatePresence>
          {(!started || ended) && !playing && (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={play}
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[color-mix(in_oklab,var(--c-bg)_55%,transparent)] backdrop-blur-[2px]"
              aria-label={ended ? 'Смотреть снова' : 'Смотреть видеоурок'}
            >
              <motion.span
                className="grid h-20 w-20 place-items-center rounded-full text-[var(--c-bg)] shadow-lg"
                style={{ background: color }}
                whileHover={{ scale: 1.08 }}
                animate={{ boxShadow: [`0 0 0 0 color-mix(in oklab, ${color} 50%, transparent)`, `0 0 0 18px color-mix(in oklab, ${color} 0%, transparent)`] }}
                transition={{ boxShadow: { duration: 1.8, repeat: Infinity } }}
              >
                {ended ? (
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5" /></svg>
                ) : (
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
                )}
              </motion.span>
              <span className="ui text-sm font-semibold">{ended ? 'Смотреть снова' : `Смотреть · ${fmt(total)}`}</span>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* controls */}
      <div className="ui border-t border-line px-3 pb-2.5 pt-2">
        <div className="flex h-5 items-center gap-[3px]">
          {segs.map((s) => {
            const fill = Math.max(0, Math.min(1, (elapsed - s.start) / s.len))
            return (
              <button
                key={s.si}
                onClick={() => toScene(s.si)}
                title={s.title}
                className="group/seg relative h-full"
                style={{ flex: s.len }}
                aria-label={`Глава ${s.si + 1}: ${s.title}`}
              >
                <span className="absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 overflow-hidden rounded-full bg-[var(--c-border)] transition-[height] group-hover/seg:h-[8px]">
                  <span className="block h-full rounded-full" style={{ width: `${fill * 100}%`, background: color }} />
                </span>
              </button>
            )
          })}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm">
          <button className="btn btn-sm" onClick={() => seek(idx - 1)} aria-label="Предыдущая фраза">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 5.5v13L9.5 12z" /></svg>
          </button>
          <button className="btn btn-sm btn-primary min-w-[88px]" onClick={() => (playing ? pause() : play())}>
            {playing ? (
              <><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h4v14H6zM14 5h4v14h-4z" /></svg> Пауза</>
            ) : (
              <><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg> {started && !ended ? 'Дальше' : 'Играть'}</>
            )}
          </button>
          <button className="btn btn-sm" onClick={() => seek(idx + 1)} aria-label="Следующая фраза">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M16 5h2v14h-2zM4 5.5v13L14.5 12z" /></svg>
          </button>
          <span className="ml-1 tabular-nums text-muted">{fmt(elapsed)} / {fmt(total)}</span>

          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <button className={`btn btn-sm ${muted ? '' : 'btn-on'}`} onClick={() => { setMuted(!muted); run.current++; stopSpeech(); if (playing) { setPlaying(false); requestAnimationFrame(() => setPlaying(true)) } }} disabled={!canSpeak && !studioOk} title="Озвучка">
              {mode === 'silent' ? 'Звук выкл.' : 'Звук'}
            </button>
            <button className={`btn btn-sm ${caps ? 'btn-on' : ''}`} onClick={() => setCaps(!caps)} title="Субтитры (C)">Субтитры</button>
            <button className="btn btn-sm tabular-nums" onClick={() => { const r = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; run.current++; stopSpeech(); setRate(r) }} title="Скорость">
              {String(rate).replace('.', ',')}×
            </button>
            {(voices.length > 1 || (studioOk && voices.length > 0)) && (
              <select
                className="btn btn-sm max-w-[150px] truncate"
                value={mode === 'studio' || (studioOk && !browserVoice) ? STUDIO : voice?.name}
                onChange={(e) => { setVoiceName(e.target.value); try { localStorage.setItem(VOICE_KEY, e.target.value) } catch { /* ignore */ } run.current++; stopSpeech() }}
                aria-label="Голос"
              >
                {studioOk && <option value={STUDIO}>Светлана · студия</option>}
                {voices.map((v) => <option key={v.name} value={v.name}>{v.name.replace(/^(Microsoft|Google)\s*/, '').replace(/\s*-\s*Russian.*$/, '').replace(/\(.*?\)/g, '').trim() || v.name}</option>)}
              </select>
            )}
            <button className="btn btn-sm" onClick={toggleFull} aria-label="Во весь экран">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">{full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</svg>
            </button>
          </div>
        </div>
        {!studioOk && studio !== null && canSpeak && voices.length === 0 && !muted && (
          <p className="mt-1 text-xs text-muted">Русский голос не найден в браузере — видео идёт с субтитрами. Лучше всего звучит в Microsoft Edge или Chrome.</p>
        )}
      </div>
    </div>
  )
}
