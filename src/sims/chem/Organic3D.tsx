import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { Scene3D, Stick } from '../../components/Scene3D'
import { Segmented, Slider } from '../../components/Controls'
import { LineChart } from '../../components/LineChart'
import { Tex } from '../../components/Tex'
import { actions } from '../../lib/progress'
import { atomColor } from './chem'

/* Organic molecules from a chain description. Each carbon gets its hybridisation
   from its bonds (sp³ tetrahedral, sp² trigonal, sp linear), substituents fill the
   free directions, hydrogens fill the rest. */

type Group = 'OH' | '=O' | 'NH2' | 'Cl'
interface Spec { n: number; bonds: number[]; subs: Group[][]; ring?: boolean }
interface Atom { s: string; p: THREE.Vector3; fg?: boolean }
interface Bond { a: number; b: number; order: number }

export type ClassId = 'alkane' | 'alkene' | 'alkyne' | 'alcohol' | 'aldehyde' | 'acid' | 'special'

const ROOT = ['мет', 'эт', 'проп', 'бут', 'пент', 'гекс', 'гепт', 'окт']
const TRIV: Record<string, string> = {
  'alkene-2': 'этилен', 'alkyne-2': 'ацетилен', 'aldehyde-1': 'формальдегид', 'aldehyde-2': 'уксусный альдегид', 'acid-1': 'муравьиная кислота', 'acid-2': 'уксусная кислота', 'acid-4': 'масляная кислота', 'alcohol-1': 'метиловый спирт', 'alcohol-2': 'этиловый спирт',
}

export const CLASSES: { id: ClassId; name: string; general: string; min: number; max: number; group?: string; desc: string }[] = [
  { id: 'alkane', name: 'Алканы', general: 'C_nH_{2n+2}', min: 1, max: 8, desc: 'Только одинарные связи C–C, все атомы углерода sp³, углы 109,5°. Реакции замещения (галогенирование), горение.' },
  { id: 'alkene', name: 'Алкены', general: 'C_nH_{2n}', min: 2, max: 8, group: 'C=C', desc: 'Одна двойная связь C=C (σ + π), атомы при ней sp², плоский фрагмент 120°. Реакции присоединения: обесцвечивают бромную воду.' },
  { id: 'alkyne', name: 'Алкины', general: 'C_nH_{2n-2}', min: 2, max: 8, group: 'C≡C', desc: 'Тройная связь (σ + 2π), атомы при ней sp, фрагмент линейный 180°. Присоединяют вдвое больше реагента, чем алкены.' },
  { id: 'alcohol', name: 'Спирты', general: 'C_nH_{2n+1}OH', min: 1, max: 8, group: '–OH', desc: 'Гидроксильная группа –OH. Водородные связи между молекулами — поэтому кипят намного выше алканов.' },
  { id: 'aldehyde', name: 'Альдегиды', general: 'C_nH_{2n}O', min: 1, max: 6, group: '–CHO', desc: 'Карбонильная группа C=O на конце цепи. Реакция «серебряного зеркала», окисляются до кислот.' },
  { id: 'acid', name: 'Карбоновые кислоты', general: 'C_nH_{2n}O_2', min: 1, max: 6, group: '–COOH', desc: 'Карбоксильная группа –COOH. Слабые кислоты: с металлами, оксидами, щелочами, со спиртами дают сложные эфиры.' },
  { id: 'special', name: 'Особые', general: '', min: 0, max: 0, desc: 'Ароматические соединения и вещества живой природы.' },
]

const SPECIAL: { id: string; name: string; spec: Spec; note: string }[] = [
  { id: 'benzene', name: 'Бензол', spec: { n: 6, bonds: [2, 1, 2, 1, 2, 1], subs: [[], [], [], [], [], []], ring: true }, note: 'Арен C₆H₆: плоское кольцо, все атомы sp², единое π-облако из 6 электронов. Для бензола характерны реакции замещения, а не присоединения.' },
  { id: 'phenol', name: 'Фенол', spec: { n: 6, bonds: [2, 1, 2, 1, 2, 1], subs: [['OH'], [], [], [], [], []], ring: true }, note: 'C₆H₅OH: группа –OH прямо на бензольном кольце. Кислотнее спиртов — реагирует со щёлочью; с FeCl₃ даёт фиолетовую окраску.' },
  { id: 'glycol', name: 'Этиленгликоль', spec: { n: 2, bonds: [1], subs: [['OH'], ['OH']] }, note: 'Двухатомный спирт. Многоатомные спирты с Cu(OH)₂ дают ярко-синий раствор — качественная реакция.' },
  { id: 'glycerol', name: 'Глицерин', spec: { n: 3, bonds: [1, 1], subs: [['OH'], ['OH'], ['OH']] }, note: 'Трёхатомный спирт C₃H₅(OH)₃, основа жиров: жир — сложный эфир глицерина и высших карбоновых кислот.' },
  { id: 'glucose', name: 'Глюкоза (открытая цепь)', spec: { n: 6, bonds: [1, 1, 1, 1, 1], subs: [['=O'], ['OH'], ['OH'], ['OH'], ['OH'], ['OH']] }, note: 'C₆H₁₂O₆ — альдегидоспирт: одна группа –CHO и пять –OH. Даёт «серебряное зеркало» и синий раствор с Cu(OH)₂.' },
  { id: 'glycine', name: 'Глицин', spec: { n: 2, bonds: [1], subs: [['NH2'], ['=O', 'OH']] }, note: 'Простейшая аминокислота NH₂–CH₂–COOH: аминогруппа (основная) и карбоксильная группа (кислотная). Из аминокислот строятся белки.' },
  { id: 'chloromethane', name: 'Хлорметан', spec: { n: 1, bonds: [], subs: [['Cl']] }, note: 'Продукт замещения в метане: CH₄ + Cl₂ → CH₃Cl + HCl (на свету).' },
]

export function specFor(c: ClassId, n: number): Spec {
  const bonds = Array(Math.max(0, n - 1)).fill(1)
  const subs: Group[][] = Array.from({ length: n }, () => [])
  if (c === 'alkene') bonds[0] = 2
  if (c === 'alkyne') bonds[0] = 3
  if (c === 'alcohol') subs[0] = ['OH']
  if (c === 'aldehyde') subs[0] = ['=O']
  if (c === 'acid') subs[0] = ['=O', 'OH']
  return { n, bonds, subs }
}

export function nameFor(c: ClassId, n: number) {
  const root = ROOT[n - 1]
  const pos = n > 3 ? '-1' : ''
  const sys = c === 'alkane' ? root + 'ан' : c === 'alkene' ? root + 'ен' + pos : c === 'alkyne' ? root + 'ин' + pos : c === 'alcohol' ? root + 'анол' + (n > 2 ? '-1' : '') : c === 'aldehyde' ? root + 'аналь' : root + 'ановая кислота'
  return { sys, triv: TRIV[`${c}-${n}`] }
}

const BL: Record<number, number> = { 1: 1.5, 2: 1.34, 3: 1.2 }
const Z = new THREE.Vector3(0, 0, 1)

function buildMolecule(spec: Spec): { atoms: Atom[]; bonds: Bond[] } {
  const atoms: Atom[] = []
  const bonds: Bond[] = []
  const cpos: THREE.Vector3[] = []
  if (spec.ring) {
    for (let i = 0; i < 6; i++) cpos.push(new THREE.Vector3(Math.cos((i * Math.PI) / 3) * 1.39, Math.sin((i * Math.PI) / 3) * 1.39, 0))
  } else {
    let p = new THREE.Vector3(0, 0, 0)
    let dir = new THREE.Vector3(Math.cos(Math.PI / 6), Math.sin(Math.PI / 6), 0)
    cpos.push(p.clone())
    for (let i = 1; i < spec.n; i++) {
      const order = spec.bonds[i - 1]
      const prevTriple = i >= 2 && spec.bonds[i - 2] === 3
      if (order !== 3 && !prevTriple && i > 1) dir = new THREE.Vector3(dir.x, -dir.y, 0) // zigzag
      p = p.clone().addScaledVector(dir, BL[order])
      cpos.push(p.clone())
    }
  }
  cpos.forEach((p) => atoms.push({ s: 'C', p }))
  const nb: number[][] = cpos.map(() => [])
  const order = (i: number, j: number) => (spec.ring ? spec.bonds[Math.min(i, j) === 0 && Math.max(i, j) === 5 ? 5 : Math.min(i, j)] : spec.bonds[Math.min(i, j)])
  for (let i = 0; i < cpos.length - 1; i++) { bonds.push({ a: i, b: i + 1, order: spec.bonds[i] }); nb[i].push(i + 1); nb[i + 1].push(i) }
  if (spec.ring) { bonds.push({ a: 5, b: 0, order: spec.bonds[5] }); nb[5].push(0); nb[0].push(5) }

  for (let i = 0; i < cpos.length; i++) {
    const subs = spec.subs[i] ?? []
    const piC = nb[i].reduce((a, j) => a + order(i, j) - 1, 0)
    const piO = subs.includes('=O') ? 1 : 0
    const pi = piC + piO
    const steric = pi >= 2 ? 2 : pi === 1 ? 3 : 4
    const us = nb[i].map((j) => cpos[j].clone().sub(cpos[i]).normalize())
    const free = freeDirs(us, steric)
    const valenceLeft = 4 - nb[i].reduce((a, j) => a + order(i, j), 0)
    let k = 0
    const place = (s: string, d: THREE.Vector3, len: number, fg = false) => { const idx = atoms.length; atoms.push({ s, p: cpos[i].clone().addScaledVector(d, len), fg }); return idx }
    let used = 0
    for (const g of subs) {
      const d = free[k++] ?? new THREE.Vector3(0, 0, 1)
      if (g === '=O') { const o = place('O', d, 1.22, true); bonds.push({ a: i, b: o, order: 2 }); used += 2 }
      if (g === 'Cl') { const c = place('Cl', d, 1.77, true); bonds.push({ a: i, b: c, order: 1 }); used += 1 }
      if (g === 'OH') {
        const o = place('O', d, 1.43, true); bonds.push({ a: i, b: o, order: 1 }); used += 1
        const perp = new THREE.Vector3().crossVectors(d, Z).normalize()
        if (perp.lengthSq() < 0.1) perp.set(1, 0, 0)
        const hd = d.clone().multiplyScalar(0.33).addScaledVector(perp, 0.94).normalize()
        const h = atoms.length; atoms.push({ s: 'H', p: atoms[o].p.clone().addScaledVector(hd, 0.96), fg: true }); bonds.push({ a: o, b: h, order: 1 })
      }
      if (g === 'NH2') {
        const nIdx = place('N', d, 1.47, true); bonds.push({ a: i, b: nIdx, order: 1 }); used += 1
        const perp = new THREE.Vector3().crossVectors(d, Z).normalize()
        for (const sgn of [1, -1]) {
          const hd = d.clone().multiplyScalar(0.35).addScaledVector(perp, 0.8 * sgn).addScaledVector(Z, 0.5).normalize()
          const h = atoms.length; atoms.push({ s: 'H', p: atoms[nIdx].p.clone().addScaledVector(hd, 1.01), fg: true }); bonds.push({ a: nIdx, b: h, order: 1 })
        }
      }
    }
    for (let h = 0; h < valenceLeft - used; h++) {
      const d = free[k++] ?? new THREE.Vector3(0, 0, -1)
      const idx = place('H', d, 1.09)
      bonds.push({ a: i, b: idx, order: 1 })
    }
  }
  // centre the molecule
  const c = new THREE.Vector3()
  atoms.forEach((a) => c.add(a.p))
  c.divideScalar(atoms.length)
  atoms.forEach((a) => a.p.sub(c))
  return { atoms, bonds }
}

/** Directions left free around an atom with neighbour directions `us` and the given steric number. */
function freeDirs(us: THREE.Vector3[], steric: number): THREE.Vector3[] {
  const need = steric - us.length
  if (need <= 0) return []
  if (steric === 2) return [us.length ? us[0].clone().negate() : new THREE.Vector3(1, 0, 0), new THREE.Vector3(-1, 0, 0)].slice(0, need)
  if (steric === 3) {
    if (us.length === 0) return [0, 1, 2].map((k) => new THREE.Vector3(Math.cos(Math.PI / 2 + (k * 2 * Math.PI) / 3), Math.sin(Math.PI / 2 + (k * 2 * Math.PI) / 3), 0))
    if (us.length === 1) {
      const back = us[0].clone().negate()
      return [60, -60].map((deg) => back.clone().applyAxisAngle(Z, (deg * Math.PI) / 180))
    }
    return [us[0].clone().add(us[1]).normalize().negate()]
  }
  // tetrahedral
  if (us.length === 0) return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => new THREE.Vector3(...(v as [number, number, number])).normalize())
  if (us.length === 1) {
    const u = us[0]
    const e1 = new THREE.Vector3().crossVectors(u, Z).normalize()
    const e1b = e1.lengthSq() < 0.1 ? new THREE.Vector3(1, 0, 0) : e1
    // put one H in the molecular plane (anti), two above and below
    const inPlane = new THREE.Vector3().crossVectors(Z, u).normalize()
    void e1b
    return [0, 120, 240].map((deg) => {
      const a = (deg * Math.PI) / 180
      const perp = inPlane.clone().multiplyScalar(Math.cos(a)).addScaledVector(Z, Math.sin(a))
      return u.clone().multiplyScalar(-1 / 3).addScaledVector(perp, Math.sqrt(8) / 3).normalize()
    })
  }
  if (us.length === 2) {
    const b = us[0].clone().add(us[1]).normalize().negate()
    const nrm = new THREE.Vector3().crossVectors(us[0], us[1]).normalize()
    const t = (54.75 * Math.PI) / 180
    return [1, -1].map((s) => b.clone().multiplyScalar(Math.cos(t)).addScaledVector(nrm, s * Math.sin(t)).normalize())
  }
  if (us.length === 3) return [us[0].clone().add(us[1]).add(us[2]).normalize().negate()]
  return []
}

function counts(atoms: Atom[]) {
  const c: Record<string, number> = {}
  atoms.forEach((a) => { c[a.s] = (c[a.s] ?? 0) + 1 })
  return c
}
export function molTex(atoms: Atom[]) {
  const c = counts(atoms)
  return ['C', 'H', 'O', 'N', 'Cl'].filter((s) => c[s]).map((s) => s + (c[s] > 1 ? `_{${c[s]}}` : '')).join('')
}

/** Condensed structural formula, e.g. CH₃–CH₂–OH. */
function condensed(spec: Spec) {
  if (spec.ring) return spec.subs[0].includes('OH') ? 'C_6H_5{-}OH' : 'C_6H_6'
  const parts: string[] = []
  for (let i = 0; i < spec.n; i++) {
    const subs = spec.subs[i]
    const left = i > 0 ? spec.bonds[i - 1] : 0, right = i < spec.n - 1 ? spec.bonds[i] : 0
    const used = left + right + subs.reduce((a, g) => a + (g === '=O' ? 2 : 1), 0)
    const h = 4 - used
    let t = 'C' + (h > 0 ? 'H' + (h > 1 ? `_${h}` : '') : '')
    if (subs.includes('=O') && subs.includes('OH')) t = 'COOH'
    else if (subs.includes('=O') && h === 1) t = 'CHO'
    else if (subs.includes('=O')) t = 'C{=}O'
    else {
      if (subs.includes('NH2')) t = (i === 0 ? 'H_2N{-}' : '') + t
      if (subs.includes('OH')) t += 'OH'
      if (subs.includes('Cl')) t += 'Cl'
    }
    parts.push(t)
    if (i < spec.n - 1) parts.push(spec.bonds[i] === 1 ? '{-}' : spec.bonds[i] === 2 ? '{=}' : '{\\equiv}')
  }
  return parts.join('')
}

const BP_ALKANE = [-162, -89, -42, -0.5, 36, 69, 98, 126]
const BP_ALCOHOL = [65, 78, 97, 117, 138, 157, 176, 195]

export default function Organic3D() {
  const [mode, setMode] = useState<'build' | 'quiz'>('build')
  const [cls, setCls] = useState<ClassId>('alcohol')
  const [n, setN] = useState(2)
  const [sp, setSp] = useState(0)
  const [style, setStyle] = useState<'ball' | 'fill'>('ball')
  const C = CLASSES.find((c) => c.id === cls)!
  const nn = Math.max(C.min, Math.min(C.max, n))
  const spec = cls === 'special' ? SPECIAL[sp].spec : specFor(cls, nn)
  const mol = useMemo(() => buildMolecule(spec), [JSON.stringify(spec)]) // eslint-disable-line react-hooks/exhaustive-deps
  const nm = cls === 'special' ? { sys: SPECIAL[sp].name, triv: undefined } : nameFor(cls, nn)

  return (
    <div className="grid gap-4" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <Segmented size="md" value={mode} onChange={setMode} options={[{ value: 'build', label: 'Конструктор' }, { value: 'quiz', label: 'Назови вещество' }]} />
      {mode === 'quiz' ? <NameQuiz style={style} /> : (
        <>
          <div className="flex flex-wrap gap-1">
            {CLASSES.map((c) => <button key={c.id} className={`btn btn-sm ${cls === c.id ? 'btn-on' : ''}`} onClick={() => setCls(c.id)}>{c.name}</button>)}
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <MolView atoms={mol.atoms} bonds={mol.bonds} style={style} label={nm.sys} />
            <div className="grid content-start gap-3">
              {cls === 'special' ? (
                <div className="flex flex-wrap gap-1">{SPECIAL.map((s, i) => <button key={s.id} className={`btn btn-sm ${sp === i ? 'btn-on' : ''}`} onClick={() => setSp(i)}>{s.name}</button>)}</div>
              ) : (
                <Slider label="Атомов углерода в цепи" value={nn} min={C.min} max={C.max} step={1} onChange={setN} />
              )}
              <Segmented value={style} onChange={setStyle} options={[{ value: 'ball', label: 'Шаростержневая' }, { value: 'fill', label: 'Объёмная' }]} />
              <div className="rounded-md border border-line bg-panel p-4">
                <div className="font-serif text-2xl font-semibold first-letter:uppercase">{nm.sys}</div>
                {nm.triv && <div className="ui text-sm text-muted">тривиальное название: {nm.triv}</div>}
                <div className="mt-3 grid gap-2 text-[17px]">
                  <div><span className="ui mr-2 text-xs text-muted">молекулярная</span><Tex tex={`\\mathrm{${molTex(mol.atoms)}}`} /></div>
                  <div className="overflow-x-auto"><span className="ui mr-2 text-xs text-muted">сокращённая структурная</span><Tex tex={`\\mathrm{${condensed(spec)}}`} /></div>
                  {C.general && <div><span className="ui mr-2 text-xs text-muted">общая формула класса</span><Tex tex={`\\mathrm{${C.general}}`} /></div>}
                </div>
                <p className="ui mt-3 text-sm text-muted">{cls === 'special' ? SPECIAL[sp].note : C.desc}</p>
                {C.group && <p className="ui mt-1 text-sm">Функциональная группа: <b>{C.group}</b> {cls !== 'alkene' && cls !== 'alkyne' && <span className="text-muted">(атомы подсвечены)</span>}</p>}
              </div>
            </div>
          </div>
          {(cls === 'alkane' || cls === 'alcohol') && (
            <LineChart
              title="Температура кипения растёт с длиной цепи"
              height={200}
              xLabel="атомов C"
              yLabel="°C"
              cursorX={nn}
              series={[
                { name: 'алканы', color: 'var(--s1)', points: BP_ALKANE.map((v, i) => [i + 1, v] as [number, number]) },
                { name: 'спирты', color: 'var(--s2)', points: BP_ALCOHOL.map((v, i) => [i + 1, v] as [number, number]) },
              ]}
              refY={[{ y: 25, label: 'комнатная' }]}
            />
          )}
        </>
      )}
    </div>
  )
}

function MolView({ atoms, bonds, style, label, height = 440 }: { atoms: Atom[]; bonds: Bond[]; style: 'ball' | 'fill'; label: string; height?: number }) {
  const R: Record<string, number> = { C: 0.34, H: 0.22, O: 0.32, N: 0.33, Cl: 0.42 }
  const VDW: Record<string, number> = { C: 0.85, H: 0.6, O: 0.76, N: 0.78, Cl: 0.9 }
  const ext = Math.max(...atoms.map((a) => a.p.length()), 2)
  return (
    <Scene3D camera={[0, 0.6, ext * 2.2 + 3]} height={height} autoRotate shadows={false} overlay={<div className="ui rounded border border-line bg-panel/90 px-3 py-2 text-sm backdrop-blur first-letter:uppercase">{label}</div>}>
      <group>
        {atoms.map((a, i) => (
          <mesh key={i} position={a.p}>
            <sphereGeometry args={[style === 'fill' ? VDW[a.s] : R[a.s], 32, 32]} />
            <meshPhysicalMaterial color={atomColor(a.s)} roughness={0.3} clearcoat={0.4} emissive={a.fg ? '#ff9a3c' : '#000'} emissiveIntensity={a.fg && style === 'ball' ? 0.18 : 0} />
          </mesh>
        ))}
        {style === 'ball' && bonds.map((b, k) => {
          const A = atoms[b.a].p, B = atoms[b.b].p
          if (b.order === 1) return <Stick key={k} a={A} b={B} r={0.09} color="#b9bfca" />
          const d = B.clone().sub(A)
          const off = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 0, 1)).normalize().multiplyScalar(0.13)
          if (off.lengthSq() < 1e-4) off.set(0, 0.13, 0)
          const lines = b.order === 2 ? [-1, 1] : [-1.4, 0, 1.4]
          return <group key={k}>{lines.map((s) => <Stick key={s} a={A.clone().addScaledVector(off, s)} b={B.clone().addScaledVector(off, s)} r={0.055} color="#b9bfca" />)}</group>
        })}
      </group>
    </Scene3D>
  )
}

/* ---------------- naming game ---------------- */

const POOL: [ClassId, number][] = [
  ['alkane', 1], ['alkane', 2], ['alkane', 3], ['alkane', 4], ['alkane', 5], ['alkane', 6], ['alkene', 2], ['alkene', 3], ['alkene', 4], ['alkyne', 2], ['alkyne', 3],
  ['alcohol', 1], ['alcohol', 2], ['alcohol', 3], ['aldehyde', 1], ['aldehyde', 2], ['aldehyde', 3], ['acid', 1], ['acid', 2], ['acid', 3],
]

function NameQuiz({ style }: { style: 'ball' | 'fill' }) {
  const make = () => {
    const [c, n] = POOL[Math.floor(Math.random() * POOL.length)]
    const right = nameFor(c, n).sys
    const opts = new Set([right])
    // tempting distractors: same chain length in other classes, or same class ±1 carbon
    const cands: [ClassId, number][] = [...POOL.filter(([cc, nn]) => nn === n && cc !== c), ...POOL.filter(([cc, nn]) => cc === c && Math.abs(nn - n) === 1)]
    while (opts.size < 4 && cands.length) opts.add(nameFor(...cands.splice(Math.floor(Math.random() * cands.length), 1)[0]).sys)
    while (opts.size < 4) { const [c2, n2] = POOL[Math.floor(Math.random() * POOL.length)]; opts.add(nameFor(c2, n2).sys) }
    return { c, n, right, opts: [...opts].sort(() => Math.random() - 0.5) }
  }
  const [q, setQ] = useState(make)
  const [pick, setPick] = useState<string | null>(null)
  const [score, setScore] = useState({ r: 0, t: 0 })
  const mol = useMemo(() => buildMolecule(specFor(q.c, q.n)), [q])
  const answer = (o: string) => {
    if (pick) return
    setPick(o)
    const ok = o === q.right
    setScore((s) => ({ r: s.r + (ok ? 1 : 0), t: s.t + 1 }))
    if (ok) actions.addXp(5)
  }
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <MolView atoms={mol.atoms} bonds={mol.bonds} style={style} label="Как называется это вещество?" height={400} />
      <div className="grid content-start gap-3">
        <div className="ui text-sm text-muted">Верно: <b className="text-fg">{score.r}</b> из {score.t}</div>
        <div className="grid gap-2">
          {q.opts.map((o) => (
            <button
              key={o}
              onClick={() => answer(o)}
              className={`rounded border px-4 py-3 text-left text-[16px] first-letter:uppercase transition ${pick ? (o === q.right ? 'border-good' : o === pick ? 'border-bad' : 'border-line opacity-60') : 'border-line hover:border-[var(--c-fg)]'}`}
            >
              {o}
            </button>
          ))}
        </div>
        {pick && (
          <div className="pop rounded-md border border-line bg-panel p-4">
            <div className="text-[18px]"><Tex tex={`\\mathrm{${condensed(specFor(q.c, q.n))}}`} /></div>
            <p className="ui mt-2 text-sm text-muted">Корень названия — по числу атомов C ({ROOT[q.n - 1]}-), суффикс — по классу: -ан, -ен, -ин, -ол, -аль, -овая кислота.</p>
            <button className="btn btn-primary btn-sm mt-3" onClick={() => { setQ(make()); setPick(null) }}>Следующее</button>
          </div>
        )}
      </div>
    </div>
  )
}
