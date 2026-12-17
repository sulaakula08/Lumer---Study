import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { Scene3D } from '../../components/Scene3D'
import { Segmented, Slider, Toggle } from '../../components/Controls'
import { Tex } from '../../components/Tex'
import { ELEMENTS } from './elements'
import { actions } from '../../lib/progress'

/* Hydrogen-like orbitals as probability clouds: points are drawn by rejection
   sampling of |ψ|², coloured by the sign (phase) of ψ. */

type Orb = '1s' | '2s' | '2px' | '2py' | '2pz' | '3s' | '3px' | '3py' | '3pz' | '3dxy' | '3dxz' | '3dyz' | '3dx2y2' | '3dz2' | '4s'

const PSI: Record<Orb, { f: (x: number, y: number, z: number, r: number) => number; L: number; tex: string }> = {
  '1s': { f: (_x, _y, _z, r) => Math.exp(-r), L: 5, tex: '1s' },
  '2s': { f: (_x, _y, _z, r) => (2 - r) * Math.exp(-r / 2), L: 14, tex: '2s' },
  '2px': { f: (x, _y, _z, r) => x * Math.exp(-r / 2), L: 12, tex: '2p_x' },
  '2py': { f: (_x, y, _z, r) => y * Math.exp(-r / 2), L: 12, tex: '2p_y' },
  '2pz': { f: (_x, _y, z, r) => z * Math.exp(-r / 2), L: 12, tex: '2p_z' },
  '3s': { f: (_x, _y, _z, r) => (27 - 18 * r + 2 * r * r) * Math.exp(-r / 3), L: 26, tex: '3s' },
  '3px': { f: (x, _y, _z, r) => (6 - r) * x * Math.exp(-r / 3), L: 24, tex: '3p_x' },
  '3py': { f: (_x, y, _z, r) => (6 - r) * y * Math.exp(-r / 3), L: 24, tex: '3p_y' },
  '3pz': { f: (_x, _y, z, r) => (6 - r) * z * Math.exp(-r / 3), L: 24, tex: '3p_z' },
  '3dxy': { f: (x, y, _z, r) => x * y * Math.exp(-r / 3), L: 22, tex: '3d_{xy}' },
  '3dxz': { f: (x, _y, z, r) => x * z * Math.exp(-r / 3), L: 22, tex: '3d_{xz}' },
  '3dyz': { f: (_x, y, z, r) => y * z * Math.exp(-r / 3), L: 22, tex: '3d_{yz}' },
  '3dx2y2': { f: (x, y, _z, r) => 0.5 * (x * x - y * y) * Math.exp(-r / 3), L: 22, tex: '3d_{x^2-y^2}' },
  '3dz2': { f: (x, y, z, r) => ((3 * z * z - r * r) / (2 * Math.sqrt(3))) * Math.exp(-r / 3), L: 22, tex: '3d_{z^2}' },
  '4s': { f: (_x, _y, _z, r) => (192 - 144 * r + 24 * r * r - r ** 3) * Math.exp(-r / 4), L: 40, tex: '4s' },
}

const GROUPS: Record<string, Orb[]> = {
  '1s': ['1s'], '2s': ['2s'], '2p': ['2px', '2py', '2pz'], '3s': ['3s'], '3p': ['3px', '3py', '3pz'],
  '4s': ['4s'], '3d': ['3dxy', '3dxz', '3dyz', '3dx2y2', '3dz2'],
}

function sample(orb: Orb, n: number) {
  const { f, L } = PSI[orb]
  const rnd = () => (Math.random() * 2 - 1) * L
  let max = 0
  for (let i = 0; i < 30000; i++) {
    const x = rnd(), y = rnd(), z = rnd()
    const p = f(x, y, z, Math.hypot(x, y, z)) ** 2
    if (p > max) max = p
  }
  const pos = new Float32Array(n * 3)
  const sign = new Int8Array(n)
  let k = 0
  for (let guard = 0; k < n && guard < 6e6; guard++) {
    const x = rnd(), y = rnd(), z = rnd()
    const v = f(x, y, z, Math.hypot(x, y, z))
    if (Math.random() * max * 0.6 < v * v) {
      const s = 3.2 / L
      // physics z-axis is drawn as up (three.js y)
      pos[k * 3] = x * s; pos[k * 3 + 1] = z * s; pos[k * 3 + 2] = -y * s
      sign[k] = v >= 0 ? 1 : -1
      k++
    }
  }
  return { pos: pos.slice(0, k * 3), sign: sign.slice(0, k), count: k }
}

// one orbital at a time reads best; the sum of a whole subshell is a featureless ball
const firstOf = (g: string): Orb | 'all' => (g === '2p' ? '2pz' : g === '3p' ? '3pz' : g === '3d' ? '3dz2' : 'all')

const PHASE = { plus: new THREE.Color('#3f8fe0'), minus: new THREE.Color('#e8723c') }
const SET = ['#3f8fe0', '#e8723c', '#22a884', '#c9a227', '#c75b9b']

function Cloud({ orb, n, tint }: { orb: Orb; n: number; tint?: string }) {
  const geo = useMemo(() => {
    const { pos, sign, count } = sample(orb, n)
    const col = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const c = tint ? new THREE.Color(tint) : sign[i] > 0 ? PHASE.plus : PHASE.minus
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    return g
  }, [orb, n, tint])
  return (
    <points geometry={geo}>
      <pointsMaterial size={0.045} vertexColors transparent opacity={0.75} depthWrite={false} sizeAttenuation />
    </points>
  )
}

function Axes() {
  const L = 3.6
  return (
    <group>
      {([[L, 0, 0], [0, L, 0], [0, 0, L]] as [number, number, number][]).map((p, i) => (
        <Line key={i} points={[p.map((c) => -c) as [number, number, number], p]} color="#8a93a6" lineWidth={1} transparent opacity={0.6} />
      ))}
      <mesh>
        <sphereGeometry args={[0.07, 16, 16]} />
        <meshBasicMaterial color="#c1121f" />
      </mesh>
    </group>
  )
}

/* ---------- filling diagram ---------- */
const SUBSHELLS: { id: string; boxes: number }[] = [
  { id: '1s', boxes: 1 }, { id: '2s', boxes: 1 }, { id: '2p', boxes: 3 }, { id: '3s', boxes: 1 }, { id: '3p', boxes: 3 },
  { id: '4s', boxes: 1 }, { id: '3d', boxes: 5 }, { id: '4p', boxes: 3 },
]

type Fill = Record<string, number[]> // per subshell: per box 0, 1 (↑) or 2 (↑↓)

function correctFill(z: number): Fill {
  const out: Fill = {}
  let left = z
  for (const s of SUBSHELLS) {
    const cap = s.boxes * 2
    let n = Math.min(cap, left)
    left -= n
    const boxes = Array(s.boxes).fill(0)
    for (let i = 0; i < s.boxes && n > 0; i++, n--) boxes[i] = 1
    for (let i = 0; i < s.boxes && n > 0; i++, n--) boxes[i] = 2
    out[s.id] = boxes
  }
  return out
}

const emptyFill = (): Fill => Object.fromEntries(SUBSHELLS.map((s) => [s.id, Array(s.boxes).fill(0)]))

export default function Orbitals3D() {
  const [group, setGroup] = useState('2p')
  const [single, setSingle] = useState<Orb | 'all'>(firstOf('2p'))
  const [density, setDensity] = useState(9000)
  const [phase, setPhase] = useState(true)
  const [mode, setMode] = useState<'auto' | 'self'>('self')
  const [z, setZ] = useState(8)
  const [fill, setFill] = useState<Fill>(emptyFill)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [target, setTarget] = useState(8)

  const orbs = GROUPS[group] ?? []
  const shown: Orb[] = single === 'all' ? orbs : [single]

  const auto = useMemo(() => correctFill(z), [z])
  const display = mode === 'auto' ? auto : fill
  const placed = Object.values(fill).flat().reduce((s, b) => s + b, 0)

  const clickBox = (sid: string, i: number) => {
    if (mode !== 'self') return
    if (placed >= target) { setMsg({ ok: false, text: `У ${ELEMENTS[target - 1].name} всего ${target} электронов — все уже расставлены.` }); return }
    const idx = SUBSHELLS.findIndex((s) => s.id === sid)
    // Klechkovsky: all lower subshells must be full
    for (let j = 0; j < idx; j++) {
      const s = SUBSHELLS[j]
      if (fill[s.id].reduce((a, b) => a + b, 0) < s.boxes * 2) {
        setMsg({ ok: false, text: `Правило Клечковского: сначала заполняется ${s.id} — у него ниже энергия.` })
        return
      }
    }
    const boxes = fill[sid]
    if (boxes[i] === 2) { setMsg({ ok: false, text: 'Принцип Паули: в одной орбитали не больше двух электронов, и спины у них противоположны.' }); return }
    if (boxes[i] === 1 && boxes.some((b) => b === 0)) { setMsg({ ok: false, text: 'Правило Хунда: сначала по одному электрону в каждую свободную орбиталь подуровня, и только потом пары.' }); return }
    const nb = [...boxes]
    nb[i] += 1
    const nf = { ...fill, [sid]: nb }
    setFill(nf)
    if (sid in GROUPS) { setGroup(sid); setSingle(firstOf(sid)) }
    if (placed + 1 === target) {
      setMsg({ ok: true, text: `Верно! Это ${ELEMENTS[target - 1].name}. Конфигурация построена по всем трём правилам.` })
      actions.addXp(15)
    } else setMsg({ ok: true, text: `Электрон ${placed + 1} на месте.` })
  }

  const newTarget = () => { const t = 3 + Math.floor(Math.random() * 28); setTarget(t); setFill(emptyFill()); setMsg(null) }

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <div className="flex flex-wrap items-center gap-2">
        <Segmented value={group} onChange={(g) => { setGroup(g); setSingle(firstOf(g)) }} options={Object.keys(GROUPS).map((g) => ({ value: g, label: g }))} />
        {orbs.length > 1 && (
          <Segmented value={single} onChange={setSingle} options={[{ value: 'all' as const, label: 'все' }, ...orbs.map((o) => ({ value: o, label: <Tex tex={PSI[o].tex} /> }))]} />
        )}
      </div>
      <Scene3D
        camera={[5, 3.5, 6]}
        accent="var(--ink-chem)"
        shadows={false}
        env={false}
        tour={[
          { pos: [0, 0.01, 8], caption: 'Каждая точка — возможное положение электрона. Где точки гуще, там электрон бывает чаще.' },
          { pos: [7, 1, 1], caption: 'Цвет — знак волновой функции (фаза). У p-орбитали две доли с разными знаками.' },
          { pos: [0, 8, 0.01], caption: 'В ядре и на узловых плоскостях электрон не бывает никогда.' },
        ]}
        overlay={<div className="ui rounded border border-line bg-panel/90 px-3 py-2 text-sm backdrop-blur">Орбиталь <Tex tex={single === 'all' ? group : PSI[single].tex} /></div>}
      >
        <Axes />
        {shown.map((o, i) => <Cloud key={o + density + phase} orb={o} n={Math.round(density / Math.sqrt(shown.length))} tint={!phase || shown.length > 1 ? SET[i % SET.length] : undefined} />)}
      </Scene3D>
      <div className="flex flex-wrap items-center gap-4 rounded-md border border-line bg-panel px-4 py-3">
        <div className="w-56"><Slider label="Точек в облаке" value={density} min={2000} max={20000} step={1000} onChange={setDensity} /></div>
        <Toggle checked={phase} onChange={setPhase} label="Цвет по фазе (для одной орбитали)" />
      </div>

      <div className="rounded-md border border-line bg-panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="font-semibold">Схема заполнения орбиталей</div>
          <Segmented value={mode} onChange={(m) => { setMode(m); setMsg(null) }} options={[{ value: 'self', label: 'Заполни сам' }, { value: 'auto', label: 'Показать ответ' }]} />
        </div>
        {mode === 'self' ? (
          <div className="ui mb-3 flex flex-wrap items-center gap-2 text-sm">
            Расставьте электроны атома <b className="text-base">{ELEMENTS[target - 1].name} ({ELEMENTS[target - 1].sym})</b>, Z = {target}. Нажимайте на ячейки.
            <span className="chip">{placed}/{target}</span>
            <button className="btn btn-sm" onClick={() => { setFill(emptyFill()); setMsg(null) }}>Заново</button>
            <button className="btn btn-sm" onClick={newTarget}>Другой элемент</button>
          </div>
        ) : (
          <div className="mb-3 max-w-md"><Slider label={`Элемент: ${ELEMENTS[z - 1].name} (${ELEMENTS[z - 1].sym})`} value={z} min={1} max={36} onChange={setZ} /></div>
        )}
        <div className="overflow-x-auto">
          <div className="flex min-w-max flex-wrap items-end gap-4">
            {SUBSHELLS.map((s) => (
              <div key={s.id} className="grid gap-1">
                <div className="flex gap-[2px]">
                  {display[s.id].map((b, i) => (
                    <button
                      key={i}
                      onClick={() => clickBox(s.id, i)}
                      className={`ui flex h-11 w-9 items-center justify-center border text-lg leading-none ${mode === 'self' ? 'hover:border-[var(--accent)]' : ''} ${b ? 'border-[var(--accent)]' : 'border-line'}`}
                      aria-label={`${s.id}, орбиталь ${i + 1}: ${b} электрон(а)`}
                    >
                      {b === 0 ? '' : b === 1 ? '↑' : '↑↓'}
                    </button>
                  ))}
                </div>
                <button className="ui text-center text-sm text-muted hover:text-fg" onClick={() => s.id in GROUPS && setGroup(s.id)}>{s.id}</button>
              </div>
            ))}
          </div>
        </div>
        {msg && mode === 'self' && <div className={`ui pop mt-3 rounded border px-3 py-2 text-sm ${msg.ok ? 'border-good' : 'border-bad text-bad'}`}>{msg.text}</div>}
        <div className="mt-3 text-sm text-muted">Порядок заполнения по энергии: 1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p. У хрома и меди бывают исключения, они разобраны в теории урока.</div>
      </div>
    </div>
  )
}
