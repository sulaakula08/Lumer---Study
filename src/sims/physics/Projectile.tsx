import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Line, Grid } from '@react-three/drei'
import * as THREE from 'three'
import { Readout, Segmented, Slider, Toggle } from '../../components/Controls'
import { LineChart } from '../../components/LineChart'
import { actions, useProgress } from '../../lib/progress'
import { webglOK } from '../../components/Scene3D'

const PLANETS = { earth: { g: 9.81, name: 'Земля' }, moon: { g: 1.62, name: 'Луна' }, mars: { g: 3.71, name: 'Марс' } }

interface Pt { t: number; x: number; y: number; vx: number; vy: number }

export function simulate(v0: number, angDeg: number, h0: number, g: number, k: number): Pt[] {
  const a = (angDeg * Math.PI) / 180
  let vx = v0 * Math.cos(a), vy = v0 * Math.sin(a), x = 0, y = h0, t = 0
  const dt = 0.004
  const out: Pt[] = [{ t, x, y, vx, vy }]
  for (let i = 0; i < 200000; i++) {
    const v = Math.hypot(vx, vy)
    const ax = -k * v * vx
    const ay = -g - k * v * vy
    // semi-implicit Euler is plenty at this dt
    vx += ax * dt; vy += ay * dt
    const nx = x + vx * dt, ny = y + vy * dt
    t += dt
    if (ny < 0) {
      const f = y / (y - ny)
      out.push({ t: t - dt + f * dt, x: x + (nx - x) * f, y: 0, vx, vy })
      break
    }
    x = nx; y = ny
    if (i % 5 === 0) out.push({ t, x, y, vx, vy })
  }
  return out
}

export default function Projectile() {
  const [angle, setAngle] = useState(45)
  const [v0, setV0] = useState(20)
  const [h0, setH0] = useState(0)
  const [planet, setPlanet] = useState<keyof typeof PLANETS>('earth')
  const [drag, setDrag] = useState(false)
  const [mode, setMode] = useState<'sandbox' | 'challenge'>('sandbox')
  const [view, setView] = useState<'2d' | '3d'>('2d')
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [scrub, setScrub] = useState<number | null>(null)
  const [ghosts, setGhosts] = useState<Pt[][]>([])
  const [target, setTarget] = useState(() => 25 + Math.round(Math.random() * 40))
  const [shots, setShots] = useState(0)
  const [msg, setMsg] = useState<string | null>(null)
  const prog = useProgress()
  const g = PLANETS[planet].g
  const k = drag ? 0.02 : 0

  const path = useMemo(() => simulate(v0, angle, h0, g, k), [v0, angle, h0, g, k])
  const T = path[path.length - 1].t
  const R = path[path.length - 1].x
  const H = Math.max(...path.map((p) => p.y))

  const shownT = scrub ?? time
  const cur = useMemo(() => {
    let lo = 0
    for (let i = 0; i < path.length; i++) if (path[i].t <= shownT) lo = i
    return path[lo]
  }, [path, shownT])

  // animation
  useEffect(() => {
    if (!playing) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = (now - last) / 1000
      last = now
      setTime((t) => {
        const n = t + dt * Math.max(1, T / 3.5)
        if (n >= T) { setPlaying(false); return T }
        return n
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, T])

  // relaunch on parameter change in sandbox
  useEffect(() => {
    if (mode === 'sandbox') { setTime(0); setPlaying(true) }
  }, [path, mode])

  const fire = () => {
    setGhosts((gs) => [...gs.slice(-4), path])
    setTime(0)
    setPlaying(true)
    if (mode === 'challenge') {
      const n = shots + 1
      setShots(n)
      const hit = Math.abs(R - target) <= 1.5
      setTimeout(() => {
        if (hit) {
          const best = actions.setScore('projectile:shots', n, true)
          actions.addXp(20)
          setMsg(`Попадание с ${n}-й попытки!${best ? ' Новый рекорд!' : ''}`)
        } else setMsg(R < target ? `Недолёт на ${(target - R).toFixed(1)} м` : `Перелёт на ${(R - target).toFixed(1)} м`)
      }, 900)
    }
  }

  const newTarget = () => { setTarget(20 + Math.round(Math.random() * 50)); setShots(0); setMsg(null); setGhosts([]) }

  // exact (no drag) values for comparison
  const a = (angle * Math.PI) / 180
  const vy0 = v0 * Math.sin(a)
  const Texact = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * h0)) / g
  const Rexact = v0 * Math.cos(a) * Texact
  const Hexact = h0 + (vy0 * vy0) / (2 * g)

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-phys)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={mode} onChange={(m) => { setMode(m); setMsg(null); setShots(0); setGhosts([]) }} options={[{ value: 'sandbox', label: 'Песочница' }, { value: 'challenge', label: 'Попади в цель' }]} />
        <Segmented value={view} onChange={setView} options={[{ value: '2d', label: '2D' }, { value: '3d', label: '3D' }]} />
      </div>

      {view === '2d' ? (
        <Canvas2D path={path} cur={cur} ghosts={ghosts} target={mode === 'challenge' ? target : null} h0={h0} />
      ) : webglOK() ? (
        <Scene3DView path={path} t={shownT} target={mode === 'challenge' ? target : null} />
      ) : (
        <div className="card p-6 text-center text-sm text-muted">WebGL недоступен — используйте 2D-вид.</div>
      )}

      {mode === 'challenge' && (
        <div className="flex flex-wrap items-center gap-2 rounded border border-line bg-panel-2 px-3 py-2 text-sm">
          <span>Цель на расстоянии <b className="font-mono">{target} м</b> (±1,5 м)</span>
          <span className="chip">Выстрелов: {shots}</span>
          {prog.scores['projectile:shots'] !== undefined && <span className="chip">Рекорд: {prog.scores['projectile:shots']}</span>}
          {msg && <span className="pop font-semibold">{msg}</span>}
          <button className="btn btn-sm ml-auto" onClick={newTarget}>Новая цель</button>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2">
        <div className="grid gap-3 rounded-md border border-line bg-panel p-4">
          <Slider label="Угол броска α" value={angle} min={0} max={90} unit="°" onChange={setAngle} />
          <Slider label="Начальная скорость v₀" value={v0} min={1} max={40} step={0.5} unit="м/с" onChange={setV0} />
          <Slider label="Начальная высота h₀" value={h0} min={0} max={30} step={0.5} unit="м" onChange={setH0} />
          <div className="flex flex-wrap items-center gap-3">
            <Segmented value={planet} onChange={setPlanet} options={Object.entries(PLANETS).map(([v, p]) => ({ value: v as keyof typeof PLANETS, label: p.name }))} />
            <Toggle checked={drag} onChange={setDrag} label="Сопротивление воздуха" />
          </div>
          <div className="flex gap-2">
            <button className="btn btn-primary" onClick={fire}>{mode === 'challenge' ? 'Огонь!' : 'Запустить'}</button>
            <button className="btn" onClick={() => setPlaying((p) => !p)}>{playing ? 'Пауза' : 'Пуск'}</button>
          </div>
        </div>
        <div className="grid content-start gap-2 rounded-md border border-line bg-panel p-4">
          <div className="grid grid-cols-3 gap-2">
            <Readout label="Время полёта" value={T.toFixed(2)} unit="с" />
            <Readout label="Дальность" value={R.toFixed(1)} unit="м" />
            <Readout label="Макс. высота" value={H.toFixed(1)} unit="м" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Readout label="t" value={cur.t.toFixed(2)} unit="с" />
            <Readout label="vₓ" value={cur.vx.toFixed(1)} unit="м/с" />
            <Readout label="v_y" value={cur.vy.toFixed(1)} unit="м/с" />
          </div>
          {drag ? (
            <div className="text-xs text-muted">Без сопротивления было бы: дальность {Rexact.toFixed(1)} м, высота {Hexact.toFixed(1)} м. Воздух «съедает» {(100 * (1 - R / Rexact)).toFixed(0)}% дальности.</div>
          ) : (
            <div className="text-xs text-muted">Формулы дают: T = {Texact.toFixed(2)} с, L = {Rexact.toFixed(1)} м, H = {Hexact.toFixed(1)} м — совпадает с моделью.</div>
          )}
        </div>
      </div>

      <div className="rounded-md border border-line bg-panel p-4">
        <LineChart
          title="Координаты от времени (наведите — модель перемотается)"
          xLabel="t, с"
          series={[
            { name: 'x(t), м', color: 'var(--s1)', points: path.map((p) => [p.t, p.x]) },
            { name: 'y(t), м', color: 'var(--s2)', points: path.map((p) => [p.t, p.y]) },
          ]}
          cursorX={shownT}
          onHoverX={(x) => setScrub(x === null ? null : Math.min(T, Math.max(0, x)))}
        />
      </div>
    </div>
  )
}

function Canvas2D({ path, cur, ghosts, target, h0 }: { path: Pt[]; cur: Pt; ghosts: Pt[][]; target: number | null; h0: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const wrap = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(800)

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(e.contentRect.width))
    if (wrap.current) ro.observe(wrap.current)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    const c = ref.current
    if (!c) return
    const H = Math.round(Math.min(420, Math.max(260, w * 0.5)))
    const dpr = window.devicePixelRatio || 1
    c.width = w * dpr
    c.height = H * dpr
    c.style.height = H + 'px'
    const ctx = c.getContext('2d')!
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    const css = getComputedStyle(document.documentElement)
    const grid = css.getPropertyValue('--c-grid').trim()
    const muted = css.getPropertyValue('--c-muted').trim()
    const fg = css.getPropertyValue('--c-fg').trim()

    const maxX = Math.max(10, ...path.map((p) => p.x), target ? target + 6 : 0, ...ghosts.flat().map((p) => p.x)) * 1.08
    const maxY = Math.max(5, ...path.map((p) => p.y), ...ghosts.flat().map((p) => p.y), h0) * 1.15
    const pad = { l: 40, b: 28, t: 14, r: 14 }
    const s = Math.min((w - pad.l - pad.r) / maxX, (H - pad.t - pad.b) / maxY)
    const X = (x: number) => pad.l + x * s
    const Y = (y: number) => H - pad.b - y * s

    ctx.clearRect(0, 0, w, H)
    // grid
    const step = [1, 2, 5, 10, 20, 50, 100, 200].find((st) => st * s > 45) ?? 500
    ctx.lineWidth = 1
    ctx.strokeStyle = grid
    ctx.fillStyle = muted
    ctx.font = '10px Inter'
    for (let x = 0; X(x) < w; x += step) {
      ctx.beginPath(); ctx.moveTo(X(x), pad.t); ctx.lineTo(X(x), Y(0)); ctx.stroke()
      ctx.fillText(String(x), X(x) - 4, H - 10)
    }
    for (let y = 0; Y(y) > 0; y += step) {
      ctx.beginPath(); ctx.moveTo(pad.l, Y(y)); ctx.lineTo(w, Y(y)); ctx.stroke()
      if (y) ctx.fillText(String(y), 8, Y(y) + 3)
    }
    ctx.fillText('м', w - 16, H - 10)
    // ground
    ctx.strokeStyle = muted
    ctx.beginPath(); ctx.moveTo(pad.l, Y(0)); ctx.lineTo(w, Y(0)); ctx.stroke()
    // tower
    if (h0 > 0) {
      ctx.fillStyle = grid
      ctx.fillRect(X(0) - 10, Y(h0), 10, h0 * s)
    }
    // target
    if (target) {
      ctx.fillStyle = '#ef4444'
      ctx.fillRect(X(target - 1.5), Y(0) - 6, 3 * s, 6)
      ctx.beginPath(); ctx.moveTo(X(target), Y(0) - 6); ctx.lineTo(X(target), Y(0) - 34); ctx.strokeStyle = fg; ctx.stroke()
      ctx.fillStyle = '#ef4444'
      ctx.beginPath(); ctx.moveTo(X(target), Y(0) - 34); ctx.lineTo(X(target) + 16, Y(0) - 28); ctx.lineTo(X(target), Y(0) - 22); ctx.fill()
    }
    // ghosts
    ghosts.forEach((gp, i) => {
      ctx.strokeStyle = muted
      ctx.globalAlpha = 0.15 + (0.25 * i) / Math.max(1, ghosts.length)
      ctx.setLineDash([4, 4])
      ctx.beginPath()
      gp.forEach((p, j) => (j ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))))
      ctx.stroke()
    })
    ctx.setLineDash([])
    ctx.globalAlpha = 1
    // full path faint
    const accent = css.getPropertyValue('--s1').trim()
    ctx.strokeStyle = accent
    ctx.globalAlpha = 0.25
    ctx.lineWidth = 2
    ctx.beginPath()
    path.forEach((p, j) => (j ? ctx.lineTo(X(p.x), Y(p.y)) : ctx.moveTo(X(p.x), Y(p.y))))
    ctx.stroke()
    ctx.globalAlpha = 1
    // travelled path
    ctx.beginPath()
    let started = false
    for (const p of path) {
      if (p.t > cur.t) break
      if (!started) { ctx.moveTo(X(p.x), Y(p.y)); started = true } else ctx.lineTo(X(p.x), Y(p.y))
    }
    ctx.stroke()
    // apex marker
    const apex = path.reduce((a, b) => (b.y > a.y ? b : a))
    ctx.fillStyle = muted
    ctx.fillText(`H = ${apex.y.toFixed(1)} м`, X(apex.x) + 6, Y(apex.y) - 6)
    // vectors
    const vs = 0.9 * Math.min(1.6, 26 / Math.max(1, Math.hypot(cur.vx, cur.vy))) * Math.max(0.6, s / 6)
    const arrow = (x: number, y: number, dx: number, dy: number, col: string) => {
      const x2 = x + dx, y2 = y + dy
      if (Math.hypot(dx, dy) < 3) return
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke()
      const an = Math.atan2(dy, dx)
      ctx.beginPath(); ctx.moveTo(x2, y2)
      ctx.lineTo(x2 - 8 * Math.cos(an - 0.4), y2 - 8 * Math.sin(an - 0.4))
      ctx.lineTo(x2 - 8 * Math.cos(an + 0.4), y2 - 8 * Math.sin(an + 0.4))
      ctx.fill()
    }
    const bx = X(cur.x), by = Y(cur.y)
    arrow(bx, by, cur.vx * vs, 0, css.getPropertyValue('--s1').trim())
    arrow(bx, by, 0, -cur.vy * vs, css.getPropertyValue('--s2').trim())
    arrow(bx, by, cur.vx * vs, -cur.vy * vs, fg)
    // ball
    ctx.fillStyle = fg
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, Math.PI * 2); ctx.fill()
    ctx.strokeStyle = css.getPropertyValue('--c-panel').trim(); ctx.lineWidth = 2; ctx.stroke()
  }, [w, path, cur, ghosts, target, h0])

  return (
    <div ref={wrap} className="relative overflow-hidden rounded-md border border-line bg-panel">
      <canvas ref={ref} className="block w-full" />
      <div className="absolute right-3 top-2 flex gap-3 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1"><i className="inline-block h-0.5 w-4" style={{ background: 'var(--s1)' }} />vₓ</span>
        <span className="inline-flex items-center gap-1"><i className="inline-block h-0.5 w-4" style={{ background: 'var(--s2)' }} />v_y</span>
        <span className="inline-flex items-center gap-1"><i className="inline-block h-0.5 w-4 bg-fg" />v</span>
      </div>
    </div>
  )
}

function Scene3DView({ path, t, target }: { path: Pt[]; t: number; target: number | null }) {
  const maxX = Math.max(10, path[path.length - 1].x, target ?? 0)
  const sc = 12 / maxX
  const pts = useMemo(() => path.map((p) => new THREE.Vector3(p.x * sc - 6, p.y * sc, 0)), [path, sc])
  let cur = path[0]
  for (const p of path) if (p.t <= t) cur = p
  return (
    <div className="h-[380px] overflow-hidden rounded-md border border-line bg-panel">
      <Canvas camera={{ position: [2, 6, 14], fov: 45 }} shadows>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 10, 5]} intensity={1.2} castShadow />
        <Grid position={[0, 0, 0]} args={[30, 30]} cellColor="#334155" sectionColor="#475569" fadeDistance={40} infiniteGrid />
        <Line points={pts} color="#38a8ff" lineWidth={3} />
        <mesh position={[cur.x * sc - 6, cur.y * sc, 0]} castShadow>
          <sphereGeometry args={[0.22, 32, 32]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.3} roughness={0.3} />
        </mesh>
        {/* shadow of ball on ground */}
        <mesh position={[cur.x * sc - 6, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.2, 24]} />
          <meshBasicMaterial color="#000" transparent opacity={0.35} />
        </mesh>
        <mesh position={[-6, 0.3, 0]} rotation={[0, 0, -0.5]}>
          <cylinderGeometry args={[0.18, 0.25, 0.9, 20]} />
          <meshStandardMaterial color="#64748b" />
        </mesh>
        {target !== null && <MovingTarget x={target * sc - 6} w={3 * sc} />}
        <OrbitControls enableDamping />
      </Canvas>
    </div>
  )
}

function MovingTarget({ x, w }: { x: number; w: number }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.z = Math.sin(clock.elapsedTime * 1.4) * 1.2
  })
  return (
    <group ref={ref} position={[x, 0, 0]}>
      <mesh position={[0, 0.05, 0]}>
        <cylinderGeometry args={[w / 2, w / 2, 0.1, 32]} />
        <meshStandardMaterial color="#ef4444" />
      </mesh>
      <mesh position={[0, 0.07, 0]}>
        <cylinderGeometry args={[w / 4, w / 4, 0.1, 32]} />
        <meshStandardMaterial color="#fff" />
      </mesh>
    </group>
  )
}
