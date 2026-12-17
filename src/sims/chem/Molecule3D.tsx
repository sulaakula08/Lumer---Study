import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Label } from '../../components/Label3D'
import * as THREE from 'three'
import { Scene3D, Stick, Arrow3 } from '../../components/Scene3D'
import { Readout, Segmented } from '../../components/Controls'
import { actions, useProgress } from '../../lib/progress'

/* VSEPR molecule builder. The central atom's lone pairs follow from its
   valence electrons: LP = (V − Σ bond orders) / 2. Steric number = bonds + LP
   picks the electron geometry; lone pairs take the positions VSEPR puts them in. */

interface Atom { sym: string; v: number; en: number; color: string; r: number; vdw: number }

const CENTRAL: Record<string, Atom> = {
  Be: { sym: 'Be', v: 2, en: 1.57, color: '#c2ff00', r: 0.42, vdw: 1.53 },
  B: { sym: 'B', v: 3, en: 2.04, color: '#ffb5b5', r: 0.42, vdw: 1.92 },
  C: { sym: 'C', v: 4, en: 2.55, color: '#3b3f46', r: 0.42, vdw: 1.7 },
  Si: { sym: 'Si', v: 4, en: 1.9, color: '#d8b68a', r: 0.5, vdw: 2.1 },
  N: { sym: 'N', v: 5, en: 3.04, color: '#3050f8', r: 0.42, vdw: 1.55 },
  P: { sym: 'P', v: 5, en: 2.19, color: '#ff8000', r: 0.5, vdw: 1.8 },
  O: { sym: 'O', v: 6, en: 3.44, color: '#e8312a', r: 0.42, vdw: 1.52 },
  S: { sym: 'S', v: 6, en: 2.58, color: '#e8c62a', r: 0.5, vdw: 1.8 },
  Cl: { sym: 'Cl', v: 7, en: 3.16, color: '#1fd01f', r: 0.5, vdw: 1.75 },
  Xe: { sym: 'Xe', v: 8, en: 2.6, color: '#429eb0', r: 0.56, vdw: 2.16 },
}

interface Sub { key: string; sym: string; order: 1 | 2; en: number; color: string; r: number; vdw: number; label: string }
const SUBS: Record<string, Sub> = {
  H: { key: 'H', sym: 'H', order: 1, en: 2.2, color: '#f4f4f4', r: 0.26, vdw: 1.2, label: 'H' },
  F: { key: 'F', sym: 'F', order: 1, en: 3.98, color: '#90e050', r: 0.32, vdw: 1.47, label: 'F' },
  Cl: { key: 'Cl', sym: 'Cl', order: 1, en: 3.16, color: '#1fd01f', r: 0.4, vdw: 1.75, label: 'Cl' },
  Br: { key: 'Br', sym: 'Br', order: 1, en: 2.96, color: '#a62929', r: 0.44, vdw: 1.85, label: 'Br' },
  O2: { key: 'O2', sym: 'O', order: 2, en: 3.44, color: '#e8312a', r: 0.36, vdw: 1.52, label: '=O' },
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize()
const TET_A = Math.acos(-1 / 3)
const GEOM: Record<number, { pos: THREE.Vector3[]; lpOrder: number[] }> = {
  1: { pos: [v(1, 0, 0)], lpOrder: [0] },
  2: { pos: [v(1, 0, 0), v(-1, 0, 0)], lpOrder: [0, 1] },
  3: { pos: [0, 1, 2].map((i) => v(Math.sin((i * 2 * Math.PI) / 3), Math.cos((i * 2 * Math.PI) / 3), 0)), lpOrder: [0, 1, 2] },
  4: {
    pos: [v(0, 1, 0), ...[0, 1, 2].map((i) => v(Math.sin(TET_A) * Math.cos((i * 2 * Math.PI) / 3 + Math.PI / 6), Math.cos(TET_A), Math.sin(TET_A) * Math.sin((i * 2 * Math.PI) / 3 + Math.PI / 6)))],
    lpOrder: [0, 1, 2, 3],
  },
  5: {
    pos: [v(0, 1, 0), v(0, -1, 0), ...[0, 1, 2].map((i) => v(Math.cos((i * 2 * Math.PI) / 3), 0, Math.sin((i * 2 * Math.PI) / 3)))],
    lpOrder: [2, 3, 4, 0, 1], // lone pairs go equatorial first
  },
  6: { pos: [v(0, 1, 0), v(0, -1, 0), v(1, 0, 0), v(-1, 0, 0), v(0, 0, 1), v(0, 0, -1)], lpOrder: [0, 1, 2, 3, 4, 5] },
}

const SHAPES: Record<string, { name: string; angle: string }> = {
  '1-0': { name: 'линейная (двухатомная)', angle: '—' },
  '2-0': { name: 'линейная', angle: '180°' },
  '3-0': { name: 'плоская треугольная', angle: '120°' },
  '3-1': { name: 'угловая', angle: '≈ 117–119°' },
  '4-0': { name: 'тетраэдрическая', angle: '109,5°' },
  '4-1': { name: 'тригональная пирамида', angle: '≈ 107°' },
  '4-2': { name: 'угловая', angle: '≈ 104,5°' },
  '5-0': { name: 'тригональная бипирамида', angle: '90° и 120°' },
  '5-1': { name: '«качели»', angle: '< 90° и < 120°' },
  '5-2': { name: 'Т-образная', angle: '< 90°' },
  '5-3': { name: 'линейная', angle: '180°' },
  '6-0': { name: 'октаэдрическая', angle: '90°' },
  '6-1': { name: 'квадратная пирамида', angle: '< 90°' },
  '6-2': { name: 'плоский квадрат', angle: '90°' },
}
const HYB: Record<number, string> = { 2: 'sp', 3: 'sp²', 4: 'sp³', 5: 'sp³d', 6: 'sp³d²' }

const PRESETS: [string, string, string[]][] = [
  ['CH₄', 'C', ['H', 'H', 'H', 'H']],
  ['NH₃', 'N', ['H', 'H', 'H']],
  ['H₂O', 'O', ['H', 'H']],
  ['CO₂', 'C', ['O2', 'O2']],
  ['BF₃', 'B', ['F', 'F', 'F']],
  ['SO₂', 'S', ['O2', 'O2']],
  ['CCl₄', 'C', ['Cl', 'Cl', 'Cl', 'Cl']],
  ['CH₂Cl₂', 'C', ['H', 'H', 'Cl', 'Cl']],
  ['PCl₅', 'P', ['Cl', 'Cl', 'Cl', 'Cl', 'Cl']],
  ['SF₄', 'S', ['F', 'F', 'F', 'F']],
  ['ClF₃', 'Cl', ['F', 'F', 'F']],
  ['XeF₂', 'Xe', ['F', 'F']],
  ['SF₆', 'S', ['F', 'F', 'F', 'F', 'F', 'F']],
  ['XeF₄', 'Xe', ['F', 'F', 'F', 'F']],
]

export function analyse(central: string, subs: string[]) {
  const C = CENTRAL[central]
  const used = subs.reduce((s, k) => s + SUBS[k].order, 0)
  const free = C.v - used
  const odd = free % 2 !== 0
  const lp = Math.max(0, Math.floor(free / 2))
  const sn = subs.length + lp
  const ok = free >= 0 && !odd && sn <= 6 && subs.length > 0
  const shapeKey = subs.length === 1 ? '1-0' : `${sn}-${lp}`
  return { C, used, free, odd, lp, sn, ok, shape: SHAPES[shapeKey], hyb: HYB[sn] }
}

const SUBDIG = '₀₁₂₃₄₅₆₇₈₉'
const sub = (n: number) => (n === 1 ? '' : String(n).split('').map((d) => SUBDIG[+d]).join(''))
export function formula(central: string, subs: string[]) {
  const counts: Record<string, number> = {}
  subs.forEach((k) => (counts[SUBS[k].sym] = (counts[SUBS[k].sym] ?? 0) + 1))
  const others = Object.entries(counts).sort((a, b) => (a[0] === 'H' ? -1 : b[0] === 'H' ? 1 : a[0].localeCompare(b[0])))
  const hFirst = (central === 'O' || central === 'S') && Object.keys(counts).length === 1 && counts.H
  if (hFirst) return `H${sub(counts.H)}${central}`
  // C: H first then halogens (CH₂Cl₂); others: central first
  return central + others.map(([s, n]) => s + sub(n)).join('')
}

export default function Molecule3D() {
  const [central, setCentral] = useState('C')
  const [subs, setSubs] = useState<string[]>(['H', 'H', 'H', 'H'])
  const [view, setView] = useState<'stick' | 'fill' | 'cloud'>('stick')
  const [warn, setWarn] = useState<string | null>(null)
  const [challenge, setChallenge] = useState<null | { key: string; start: number }>(null)
  const [won, setWon] = useState<string | null>(null)
  const prog = useProgress()
  const A = analyse(central, subs)

  const add = (k: string) => {
    const next = [...subs, k]
    const a = analyse(central, next)
    if (a.free < 0) { setWarn(`У ${central} всего ${CENTRAL[central].v} валентных электронов — ещё одну связь не образовать.`); return }
    if (a.sn > 6) { setWarn('Больше шести электронных пар вокруг атома не помещается.'); return }
    setWarn(null)
    setSubs(next)
  }
  const removeLast = () => { setWarn(null); setSubs(subs.slice(0, -1)) }

  useEffect(() => {
    if (!challenge || !A.ok) return
    const key = subs.length === 1 ? '1-0' : `${A.sn}-${A.lp}`
    if (key === challenge.key) {
      const secs = (performance.now() - challenge.start) / 1000
      const best = actions.setScore('molecule:build', Math.round(secs), true)
      actions.addXp(20)
      setWon(`Форма «${SHAPES[key].name}» собрана за ${secs.toFixed(1)} с — ${formula(central, subs)}.${best ? ' Новый рекорд!' : ''}`)
      setChallenge(null)
    }
  }, [subs, central, challenge, A.ok, A.sn, A.lp])

  const startChallenge = () => {
    const keys = Object.keys(SHAPES).filter((k) => k !== '1-0' && k !== '5-3')
    const key = keys[Math.floor(Math.random() * keys.length)]
    setWon(null)
    setCentral('C')
    setSubs([])
    setChallenge({ key, start: performance.now() })
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const k = e.dataTransfer.getData('text/sub')
    if (k) add(k)
  }

  return (
    <div className="grid gap-3" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="ui text-sm text-muted">Центральный атом:</span>
        <div className="flex flex-wrap gap-1">
          {Object.keys(CENTRAL).map((c) => (
            <button key={c} className={`btn btn-sm min-w-10 ${central === c ? 'btn-on' : ''}`} onClick={() => { setCentral(c); setSubs([]); setWarn(null) }}>{c}</button>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="ui text-sm text-muted">Перетащите или нажмите:</span>
        {Object.values(SUBS).map((s) => (
          <button
            key={s.key}
            draggable
            onDragStart={(e) => e.dataTransfer.setData('text/sub', s.key)}
            onClick={() => add(s.key)}
            className="btn btn-sm cursor-grab gap-2"
            title={s.order === 2 ? 'Двойная связь с кислородом' : `Атом ${s.sym}`}
          >
            <span className="inline-block h-3.5 w-3.5 rounded-full border border-line" style={{ background: s.color }} />
            {s.label}
          </button>
        ))}
        <button className="btn btn-sm" onClick={removeLast} disabled={!subs.length}>Убрать</button>
        <select className="ml-auto" value="" onChange={(e) => { const p = PRESETS.find((x) => x[0] === e.target.value); if (p) { setCentral(p[1]); setSubs(p[2]); setWarn(null) } }} aria-label="Готовые молекулы">
          <option value="">Готовые молекулы…</option>
          {PRESETS.map((p) => <option key={p[0]} value={p[0]}>{p[0]}</option>)}
        </select>
      </div>

      {challenge && (
        <div className="ui flex flex-wrap items-center gap-2 rounded border border-[var(--accent)] px-3 py-2 text-sm">
          Соберите молекулу формы <b>«{SHAPES[challenge.key].name}»</b>. Подсказка: подберите центральный атом и число связей.
          {prog.scores['molecule:build'] !== undefined && <span className="chip ml-auto">Рекорд: {prog.scores['molecule:build']} с</span>}
        </div>
      )}
      {won && <div className="ui pop rounded border border-good px-3 py-2 text-sm">{won}</div>}
      {warn && <div className="ui rounded border border-bad px-3 py-2 text-sm text-bad">{warn}</div>}

      <div onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
        <Scene3D
          camera={[0, 1.5, 7]}
          accent="var(--ink-chem)"
          autoRotate
          overlay={
            <div className="ui rounded border border-line bg-panel/90 px-3 py-2 backdrop-blur">
              <div className="font-serif text-2xl font-semibold">{subs.length ? formula(central, subs) : central}</div>
              {A.ok && <div className="text-xs text-muted">{A.shape.name}</div>}
            </div>
          }
          bottom={<div className="flex justify-center"><Segmented value={view} onChange={setView} options={[{ value: 'stick', label: 'Шаростержневая' }, { value: 'fill', label: 'Объёмная' }, { value: 'cloud', label: 'Электронные облака' }]} /></div>}
        >
          <Molecule central={central} subs={subs} view={view} lp={A.odd ? 0 : A.lp} />
        </Scene3D>
      </div>

      <div className="grid gap-3 md:grid-cols-[1fr_1fr]">
        <div className="grid grid-cols-2 gap-2 rounded-md border border-line bg-panel p-4 sm:grid-cols-3">
          <Readout label="Связей (σ)" value={subs.length} />
          <Readout label="Неподелённых пар" value={A.odd ? '—' : A.lp} />
          <Readout label="Стерическое число" value={A.odd ? '—' : A.sn} />
          <Readout label="Гибридизация" value={A.ok ? A.hyb : '—'} />
          <Readout label="Валентный угол" value={A.ok ? A.shape.angle : '—'} />
          <Readout label="Полярность" value={A.ok ? (polar(central, subs, A.lp) ? 'полярная' : 'неполярная') : '—'} />
        </div>
        <div className="grid content-start gap-2 rounded-md border border-line bg-panel p-4 text-sm">
          {A.odd ? (
            <div className="text-bad">Нечётное число электронов ({A.free}) — получился радикал. Добавьте или уберите атом.</div>
          ) : (
            <>
              <div>
                У атома <b>{central}</b> {CENTRAL[central].v} валентных электронов. На связи ушло {A.used}, осталось {A.free} → <b>{A.lp}</b> неподелённых пар.
              </div>
              <div className="text-muted">Пары отталкиваются и расходятся как можно дальше. Неподелённая пара занимает больше места, чем связь, поэтому «прижимает» связи — угол становится меньше идеального.</div>
            </>
          )}
          <button className="btn btn-sm mt-1 w-fit" onClick={startChallenge}>{challenge ? 'Другое задание' : 'Задание на скорость'}</button>
        </div>
      </div>
    </div>
  )
}

function domains(central: string, subs: string[], lp: number) {
  const sn = subs.length + lp
  const g = GEOM[Math.max(1, sn)]
  if (!g) return { bonds: [] as THREE.Vector3[], lps: [] as THREE.Vector3[] }
  const lpIdx = g.lpOrder.slice(0, lp)
  const free = g.pos.map((_, i) => i).filter((i) => !lpIdx.includes(i))
  return { bonds: free.slice(0, subs.length).map((i) => g.pos[i].clone()), lps: lpIdx.map((i) => g.pos[i].clone()) }
}

function polar(central: string, subs: string[], lp: number) {
  const { bonds, lps } = domains(central, subs, lp)
  const C = CENTRAL[central]
  const d = new THREE.Vector3()
  bonds.forEach((b, i) => d.addScaledVector(b, SUBS[subs[i]].en - C.en))
  lps.forEach((l) => d.addScaledVector(l, 0.6))
  return d.length() > 0.05 ? d : null
}

function Molecule({ central, subs, view, lp }: { central: string; subs: string[]; view: 'stick' | 'fill' | 'cloud'; lp: number }) {
  const C = CENTRAL[central]
  const { bonds, lps } = useMemo(() => domains(central, subs, lp), [central, subs, lp])
  const L = 1.55
  // animated positions: each bond direction eases toward its VSEPR target
  const cur = useRef<THREE.Vector3[]>([])
  const curLp = useRef<THREE.Vector3[]>([])
  const [, tick] = useState(0)
  useFrame((_, dt) => {
    let moving = false
    const ease = 1 - Math.pow(0.0005, dt)
    const step = (arr: THREE.Vector3[], tgt: THREE.Vector3[]) => {
      while (arr.length < tgt.length) arr.push(tgt[arr.length].clone().multiplyScalar(0.3).add(new THREE.Vector3(0.01, 0.01, 0.01)).normalize())
      arr.length = tgt.length
      arr.forEach((p, i) => {
        if (p.distanceTo(tgt[i]) > 0.002) { p.lerp(tgt[i], ease).normalize(); moving = true }
      })
    }
    step(cur.current, bonds)
    step(curLp.current, lps)
    if (moving) tick((x) => x + 1)
  })
  const dip = polar(central, subs, lp)
  const scale = view === 'fill' ? 0.62 : 1

  return (
    <group>
      <mesh castShadow>
        <sphereGeometry args={[view === 'fill' ? C.vdw * scale : C.r, 48, 48]} />
        <meshPhysicalMaterial color={C.color} roughness={0.3} clearcoat={0.5} />
      </mesh>
      <Label center style={{ pointerEvents: 'none' }}><div className="ui text-sm font-bold text-white mix-blend-difference">{C.sym}</div></Label>
      {cur.current.map((d, i) => {
        const S = SUBS[subs[i]]
        if (!S) return null
        const p = d.clone().multiplyScalar(L + (S.r - 0.3))
        const perp = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize().multiplyScalar(0.07)
        return (
          <group key={i}>
            {view !== 'fill' && (S.order === 2 ? (
              <>
                <Stick a={perp.clone()} b={p.clone().add(perp)} r={0.05} color="#b9c0cc" />
                <Stick a={perp.clone().negate()} b={p.clone().sub(perp)} r={0.05} color="#b9c0cc" />
              </>
            ) : (
              <Stick a={[0, 0, 0]} b={p} r={0.075} color="#b9c0cc" />
            ))}
            <mesh position={p} castShadow>
              <sphereGeometry args={[view === 'fill' ? S.vdw * scale : S.r, 40, 40]} />
              <meshPhysicalMaterial color={S.color} roughness={0.35} clearcoat={0.4} />
            </mesh>
            {view === 'cloud' && <Lobe dir={d} len={L * 0.62} color="#7aa7ff" opacity={0.18} />}
          </group>
        )
      })}
      {curLp.current.map((d, i) => (
        <group key={'lp' + i}>
          <Lobe dir={d} len={0.95} color="#ffd166" opacity={view === 'cloud' ? 0.45 : 0.3} fat />
          {view !== 'fill' && [-1, 1].map((s) => {
            const perp = new THREE.Vector3().crossVectors(d, Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0)).normalize().multiplyScalar(0.1 * s)
            return (
              <mesh key={s} position={d.clone().multiplyScalar(0.95).add(perp)}>
                <sphereGeometry args={[0.06, 12, 12]} />
                <meshBasicMaterial color="#ffb703" />
              </mesh>
            )
          })}
        </group>
      ))}
      {dip && view !== 'fill' && (
        <group position={[0, 0, 0]}>
          <Arrow3 from={dip.clone().normalize().multiplyScalar(-1.3)} vec={dip.clone().normalize().multiplyScalar(2.6)} color="#e85d75" r={0.03} />
          <Label position={dip.clone().normalize().multiplyScalar(1.6).toArray()} center style={{ pointerEvents: 'none' }}>
            <div className="ui whitespace-nowrap text-xs font-semibold text-[#e85d75]">дипольный момент</div>
          </Label>
        </group>
      )}
    </group>
  )
}

function Lobe({ dir, len, color, opacity, fat = false }: { dir: THREE.Vector3; len: number; color: string; opacity: number; fat?: boolean }) {
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()), [dir.x, dir.y, dir.z])
  return (
    <mesh position={dir.clone().multiplyScalar(len * 0.62)} quaternion={q} scale={[fat ? 0.42 : 0.3, len * 0.62, fat ? 0.42 : 0.3]}>
      <sphereGeometry args={[1, 32, 24]} />
      <meshPhysicalMaterial color={color} transparent opacity={opacity} roughness={0.2} depthWrite={false} />
    </mesh>
  )
}
