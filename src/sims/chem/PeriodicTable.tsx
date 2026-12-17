import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { Label, LabelCtx, LabelLayer, useLabelStore } from '../../components/Label3D'
import * as THREE from 'three'
import { ELEMENTS, CAT_COLOR, CAT_NAME, configTex, shells, type Element, type Cat } from './elements'
import { Segmented } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { webglOK } from '../../components/Scene3D'
import { actions, useProgress } from '../../lib/progress'

type Mode = 'cat' | 'en' | 'ie' | 'mass'
const MODE_NAME: Record<Mode, string> = { cat: 'Группы', en: 'Электроотрицательность', ie: 'Энергия ионизации', mass: 'Атомная масса' }

// dataviz sequential ramp (one hue, light → dark)
const RAMP = ['#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e']
function ramp(t: number) {
  const x = Math.max(0, Math.min(1, t)) * (RAMP.length - 1)
  const i = Math.floor(x)
  const a = new THREE.Color(RAMP[i]), b = new THREE.Color(RAMP[Math.min(RAMP.length - 1, i + 1)])
  return '#' + a.lerp(b, x - i).getHexString()
}
const lum = (hex: string) => { const c = new THREE.Color(hex); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b }

function value(e: Element, m: Mode) {
  return m === 'en' ? e.en : m === 'ie' ? e.ie : m === 'mass' ? e.mass : null
}

export default function PeriodicTable() {
  const [mode, setMode] = useState<Mode>('cat')
  const [view, setView] = useState<'table' | '3d'>('table')
  const [sel, setSel] = useState<Element>(ELEMENTS[5])
  const [hoverCat, setHoverCat] = useState<Cat | null>(null)
  const [game, setGame] = useState<null | { target: Element; found: number; start: number; miss: Element | null }>(null)
  const prog = useProgress()

  const range = useMemo(() => {
    const vals = ELEMENTS.map((e) => value(e, mode)).filter((v): v is number => v !== null)
    return [Math.min(...vals), Math.max(...vals)] as const
  }, [mode])

  const color = (e: Element) => {
    if (mode === 'cat') return CAT_COLOR[e.cat]
    const v = value(e, mode)
    if (v === null) return null
    return ramp((v - range[0]) / (range[1] - range[0]))
  }

  const pickRandom = () => ELEMENTS[Math.floor(Math.random() * 54)] // first 5 periods: school level

  const click = (e: Element) => {
    if (game) {
      if (e.z === game.target.z) {
        const found = game.found + 1
        if (found >= 10) {
          const secs = (performance.now() - game.start) / 1000
          actions.setScore('ptable:find10', Math.round(secs), true)
          actions.addXp(30)
          setGame(null)
          setSel(e)
          alertDone(secs)
          return
        }
        setGame({ ...game, found, target: pickRandom(), miss: null })
      } else setGame({ ...game, miss: e })
      return
    }
    setSel(e)
  }
  const [doneMsg, setDoneMsg] = useState<string | null>(null)
  const alertDone = (secs: number) => setDoneMsg(`Все 10 элементов найдены за ${secs.toFixed(1)} с.`)

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented value={mode} onChange={setMode} options={(Object.keys(MODE_NAME) as Mode[]).map((m) => ({ value: m, label: MODE_NAME[m] }))} />
        <div className="flex flex-wrap gap-2">
          <Segmented value={view} onChange={setView} options={[{ value: 'table', label: 'Таблица' }, { value: '3d', label: '3D-ландшафт' }]} />
          <button className={`btn btn-sm ${game ? 'btn-on' : ''}`} onClick={() => { setDoneMsg(null); setView('table'); setGame(game ? null : { target: pickRandom(), found: 0, start: performance.now(), miss: null }) }}>
            {game ? 'Остановить игру' : 'Игра «Найди элемент»'}
          </button>
        </div>
      </div>

      {game && (
        <div className="ui flex flex-wrap items-center gap-3 rounded border border-[var(--accent)] px-3 py-2 text-sm">
          <span>Найдите: <b className="text-base">{game.target.name}</b></span>
          <span className="chip">{game.found}/10</span>
          {game.miss && <span className="text-bad">Это {game.miss.name} ({game.miss.sym}). Подсказка: период {game.target.period}</span>}
          {prog.scores['ptable:find10'] !== undefined && <span className="chip ml-auto">Рекорд: {prog.scores['ptable:find10']} с</span>}
        </div>
      )}
      {doneMsg && <div className="ui pop rounded border border-good px-3 py-2 text-sm">{doneMsg}</div>}

      {view === 'table' ? (
        <div className="overflow-x-auto rounded-md border border-line bg-panel p-3">
          <div className="grid min-w-[760px] gap-[3px]" style={{ gridTemplateColumns: 'repeat(18, minmax(0, 1fr))' }}>
            {ELEMENTS.map((e) => {
              const c = color(e)
              const dim = hoverCat && hoverCat !== e.cat
              const isSel = sel.z === e.z && !game
              return (
                <button
                  key={e.z}
                  onClick={() => click(e)}
                  className={`ui relative aspect-square rounded-[3px] p-[3px] text-left leading-none transition ${isSel ? 'ring-2 ring-[var(--c-fg)] ring-offset-1 ring-offset-[var(--c-panel)]' : ''}`}
                  style={{
                    gridColumn: e.col,
                    gridRow: e.row,
                    background: c ?? 'repeating-linear-gradient(135deg, var(--c-panel-2) 0 4px, var(--c-border) 4px 5px)',
                    color: c ? (lum(c) > 0.45 ? '#10131a' : '#ffffff') : 'var(--c-muted)',
                    opacity: dim ? 0.25 : 1,
                  }}
                  title={`${e.name}, Z = ${e.z}`}
                  aria-label={`${e.name}, порядковый номер ${e.z}`}
                >
                  <span className="block text-[9px] opacity-80">{e.z}</span>
                  <span className="block text-center text-[15px] font-semibold">{e.sym}</span>
                </button>
              )
            })}
            <div className="ui flex items-center justify-center text-[10px] text-muted" style={{ gridColumn: 3, gridRow: 6 }}>57–71</div>
            <div className="ui flex items-center justify-center text-[10px] text-muted" style={{ gridColumn: 3, gridRow: 7 }}>89–103</div>
            <div style={{ gridRow: 8, gridColumn: '1 / -1', height: 8 }} />
          </div>
          {mode === 'cat' ? (
            <div className="ui mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted">
              {(Object.keys(CAT_NAME) as Cat[]).map((c) => (
                <button key={c} className="inline-flex items-center gap-1.5 hover:text-fg" onMouseEnter={() => setHoverCat(c)} onMouseLeave={() => setHoverCat(null)} onFocus={() => setHoverCat(c)} onBlur={() => setHoverCat(null)}>
                  <span className="inline-block h-3 w-3 rounded-[2px]" style={{ background: CAT_COLOR[c] }} />
                  {CAT_NAME[c]}
                </button>
              ))}
            </div>
          ) : (
            <div className="ui mt-3 flex items-center gap-2 text-xs text-muted">
              <span>{fmtV(range[0], mode)}</span>
              <span className="h-2.5 w-48 rounded-sm" style={{ background: `linear-gradient(90deg, ${RAMP.join(',')})` }} />
              <span>{fmtV(range[1], mode)}</span>
              <span className="ml-3 inline-block h-3 w-3 rounded-[2px]" style={{ background: 'repeating-linear-gradient(135deg, var(--c-panel-2) 0 3px, var(--c-border) 3px 4px)' }} />
              <span>нет данных</span>
            </div>
          )}
        </div>
      ) : webglOK() ? (
        <Landscape mode={mode} color={color} onPick={setSel} sel={sel} />
      ) : (
        <div className="card p-6 text-center text-sm text-muted">WebGL недоступен.</div>
      )}

      <ElementCard e={sel} />
    </div>
  )
}

function fmtV(v: number, m: Mode) {
  return m === 'en' ? v.toFixed(2) : m === 'ie' ? `${Math.round(v)} кДж/моль` : `${v.toFixed(0)} а.е.м.`
}

function ElementCard({ e }: { e: Element }) {
  const sh = shells(e.z)
  return (
    <div className="grid gap-4 rounded-md border border-line bg-panel p-4 md:grid-cols-[240px_1fr]">
      <div className="h-[240px] overflow-hidden rounded border border-line bg-panel-2">
        {webglOK() ? (
          <Canvas camera={{ position: [0, 3, 9], fov: 45 }}>
            <ambientLight intensity={0.7} />
            <pointLight position={[4, 5, 6]} intensity={40} />
            <Bohr shells={sh} color={CAT_COLOR[e.cat]} />
            <OrbitControls enableZoom={false} autoRotate autoRotateSpeed={0.8} />
          </Canvas>
        ) : (
          <div className="p-4 text-sm text-muted">Оболочки: {sh.join(', ')}</div>
        )}
      </div>
      <div className="grid content-start gap-3">
        <div className="flex items-baseline gap-3">
          <span className="font-serif text-5xl font-semibold" style={{ color: 'var(--accent)' }}>{e.sym}</span>
          <div>
            <h3 className="text-2xl">{e.name}</h3>
            <div className="ui text-sm text-muted">{CAT_NAME[e.cat]}</div>
          </div>
        </div>
        <dl className="ui grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
          <Fact k="Порядковый номер Z" v={String(e.z)} />
          <Fact k="Атомная масса" v={`${e.mass} а.е.м.`} />
          <Fact k="Период / группа" v={`${e.period} / ${e.group ?? (e.cat === 'lanthanide' ? 'лантаноид' : 'актиноид')}`} />
          <Fact k="Электроотрицательность" v={e.en !== null ? e.en.toFixed(2) : 'нет данных'} />
          <Fact k="Энергия ионизации" v={e.ie !== null ? `${e.ie} кДж/моль` : 'нет данных'} />
          <Fact k="Электроны по слоям" v={sh.join(' · ')} />
        </dl>
        <div>
          <div className="ui mb-1 text-xs text-muted">Электронная конфигурация</div>
          <div className="text-lg"><Tex tex={configTex(e.z)} /></div>
        </div>
        <div className="ui text-xs text-muted">Протонов {e.z}, электронов {e.z}, нейтронов ≈ {Math.round(e.mass) - e.z} (у самого распространённого изотопа).</div>
      </div>
    </div>
  )
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-xs text-muted">{k}</dt>
      <dd className="font-medium">{v}</dd>
    </div>
  )
}

function Bohr({ shells, color }: { shells: number[]; color: string }) {
  const groups = useRef<(THREE.Group | null)[]>([])
  useFrame((_, dt) => {
    groups.current.forEach((g, i) => { if (g) g.rotation.y += dt * (0.9 / (i + 1)) })
  })
  const R = (i: number) => 1.1 + i * (3.1 / Math.max(3, shells.length))
  return (
    <group rotation={[0.35, 0, 0]}>
      <mesh>
        <sphereGeometry args={[0.55, 32, 32]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      {shells.map((n, i) => (
        <group key={i} ref={(g) => { groups.current[i] = g }}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[R(i), 0.012, 8, 96]} />
            <meshBasicMaterial color="#8a93a6" />
          </mesh>
          {Array.from({ length: n }, (_, k) => {
            const a = (k / n) * Math.PI * 2
            return (
              <mesh key={k} position={[Math.cos(a) * R(i), 0, Math.sin(a) * R(i)]}>
                <sphereGeometry args={[0.09, 12, 12]} />
                <meshStandardMaterial color="#4f9bd1" emissive="#1d4d80" />
              </mesh>
            )
          })}
        </group>
      ))}
    </group>
  )
}

function Landscape({ mode, color, onPick, sel }: { mode: Mode; color: (e: Element) => string | null; onPick: (e: Element) => void; sel: Element }) {
  const [hover, setHover] = useState<Element | null>(null)
  const max = useMemo(() => Math.max(...ELEMENTS.map((e) => value(e, mode) ?? 0)), [mode])
  const labels = useLabelStore()
  useEffect(() => () => { document.body.style.cursor = '' }, [])
  return (
    <div className="relative h-[460px] overflow-hidden rounded-md border border-line bg-panel-2">
      <Canvas camera={{ position: [0, 14, 15], fov: 45 }} shadows>
        <LabelCtx.Provider value={labels}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[6, 12, 6]} intensity={1.2} castShadow />
        <group position={[-9.5 * 1.05, 0, -5.5 * 1.05]}>
          {ELEMENTS.map((e) => {
            const v = mode === 'cat' ? 0.6 + e.period * 0.25 : value(e, mode)
            const h = v === null ? 0.05 : mode === 'cat' ? v : 0.2 + (v / max) * 5
            const c = color(e) ?? '#9aa1b0'
            const isSel = sel.z === e.z
            return (
              <mesh
                key={e.z}
                position={[e.col * 1.05, h / 2, e.row * 1.05]}
                castShadow
                onPointerOver={(ev) => { ev.stopPropagation(); setHover(e); document.body.style.cursor = 'pointer' }}
                onPointerOut={() => { setHover(null); document.body.style.cursor = '' }}
                onClick={(ev) => { ev.stopPropagation(); onPick(e) }}
              >
                <boxGeometry args={[0.92, h, 0.92]} />
                <meshStandardMaterial color={c} emissive={isSel || hover?.z === e.z ? c : '#000'} emissiveIntensity={0.4} roughness={0.5} />
              </mesh>
            )
          })}
          {hover && (
            <Label position={[hover.col * 1.05, 6, hover.row * 1.05]} center style={{ pointerEvents: 'none' }}>
              <div className="ui whitespace-nowrap rounded border border-line bg-panel px-2 py-1 text-xs shadow">
                <b>{hover.sym}</b> {hover.name}: {mode === 'cat' ? CAT_NAME[hover.cat] : value(hover, mode) ?? 'нет данных'}
              </div>
            </Label>
          )}
        </group>
        <OrbitControls enableDamping maxPolarAngle={Math.PI / 2.1} />
        </LabelCtx.Provider>
      </Canvas>
      <LabelLayer store={labels} />
      <div className="ui pointer-events-none absolute bottom-2 left-3 text-xs text-muted">Высота столбика — {MODE_NAME[mode].toLowerCase()}. Видно, как тренд растёт вправо и вверх.</div>
    </div>
  )
}
