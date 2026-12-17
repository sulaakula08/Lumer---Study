import { useMemo, useState } from 'react'
import * as THREE from 'three'
import { Line } from '@react-three/drei'
import { Scene3D, Stick } from '../../components/Scene3D'
import { Segmented, Slider, Toggle } from '../../components/Controls'
import { ru } from './chem'

/* Crystal lattices: build a block of unit cells, count atoms per cell by
   position (corner 1/8, edge 1/4, face 1/2, inside 1), click an atom to see its
   coordination number, compare properties of ionic, atomic, metallic and molecular solids. */

type Kind = 'ionic' | 'atomic' | 'metallic' | 'molecular'
interface Site { p: [number, number, number]; s: string }
interface Lat {
  id: string; name: string; kind: Kind; formula: string
  basis: Site[] // fractional, conventional cubic cell
  custom?: (n: number) => Site[] // non-cubic (graphite) — absolute coordinates
  colors: Record<string, string>; radii: Record<string, number>
  bonds?: boolean; molecule?: boolean
  nodes: string; bond: string; props: string; mp: string; examples: string
}

const fcc: [number, number, number][] = [[0, 0, 0], [0.5, 0.5, 0], [0.5, 0, 0.5], [0, 0.5, 0.5]]

const LATS: Lat[] = [
  {
    id: 'nacl', name: 'Хлорид натрия', kind: 'ionic', formula: 'NaCl',
    basis: [...fcc.map((p) => ({ p, s: 'Cl' })), ...fcc.map((p) => ({ p: [p[0] + 0.5, p[1], p[2]] as [number, number, number], s: 'Na' }))],
    colors: { Na: '#9b7be0', Cl: '#4cc35a' }, radii: { Na: 0.2, Cl: 0.3 },
    nodes: 'ионы Na⁺ и Cl⁻', bond: 'ионная', props: 'твёрдые, хрупкие, тугоплавкие; расплавы и растворы проводят ток', mp: '801 °C', examples: 'NaCl, KCl, CaF₂, MgO',
  },
  {
    id: 'cscl', name: 'Хлорид цезия', kind: 'ionic', formula: 'CsCl',
    basis: [{ p: [0, 0, 0], s: 'Cl' }, { p: [0.5, 0.5, 0.5], s: 'Cs' }],
    colors: { Cs: '#c08ae8', Cl: '#4cc35a' }, radii: { Cs: 0.26, Cl: 0.28 },
    nodes: 'ионы Cs⁺ и Cl⁻', bond: 'ионная', props: 'ион крупнее — у каждого 8 соседей, а не 6, как в NaCl', mp: '646 °C', examples: 'CsCl, CsBr, NH₄Cl',
  },
  {
    id: 'cu', name: 'Медь (ГЦК)', kind: 'metallic', formula: 'Cu',
    basis: fcc.map((p) => ({ p, s: 'Cu' })),
    colors: { Cu: '#d9824a' }, radii: { Cu: 0.25 },
    nodes: 'катионы металла, между ними — «электронный газ»', bond: 'металлическая', props: 'пластичные, блестят, проводят ток и тепло', mp: '1085 °C', examples: 'Cu, Al, Au, Ag, Ni',
  },
  {
    id: 'fe', name: 'Железо (ОЦК)', kind: 'metallic', formula: 'Fe',
    basis: [{ p: [0, 0, 0], s: 'Fe' }, { p: [0.5, 0.5, 0.5], s: 'Fe' }],
    colors: { Fe: '#8a90a8' }, radii: { Fe: 0.24 },
    nodes: 'катионы металла и обобществлённые электроны', bond: 'металлическая', props: 'прочное, ковкое, проводит ток', mp: '1538 °C', examples: 'α-Fe, Cr, W, Na, K',
  },
  {
    id: 'diamond', name: 'Алмаз', kind: 'atomic', formula: 'C',
    basis: [...fcc.map((p) => ({ p, s: 'C' })), ...fcc.map((p) => ({ p: [p[0] + 0.25, p[1] + 0.25, p[2] + 0.25] as [number, number, number], s: 'C' }))],
    colors: { C: '#5b6170' }, radii: { C: 0.13 }, bonds: true,
    nodes: 'атомы углерода, каждый связан с четырьмя (sp³)', bond: 'ковалентная неполярная', props: 'самое твёрдое природное вещество, не проводит ток', mp: '≈ 3550 °C', examples: 'алмаз, кремний Si, кварц SiO₂, карборунд SiC',
  },
  {
    id: 'graphite', name: 'Графит', kind: 'atomic', formula: 'C',
    basis: [], bonds: true,
    custom: (n) => {
      const out: Site[] = []
      const a = 0.6, c = 0.85
      for (let layer = 0; layer < Math.max(2, n + 1); layer++) {
        const shift = layer % 2 ? a / Math.sqrt(3) : 0
        for (let i = -n - 1; i <= n + 1; i++) for (let j = -n - 1; j <= n + 1; j++) {
          for (const off of [0, a / Math.sqrt(3)]) {
            const x = i * a + j * a * 0.5
            const z = j * a * (Math.sqrt(3) / 2) + off + shift
            if (Math.abs(x) <= 0.55 * (n + 1) && Math.abs(z) <= 0.55 * (n + 1)) out.push({ p: [x + 0.5 * n, layer * c, z + 0.5 * n], s: 'C' })
          }
        }
      }
      return out
    },
    colors: { C: '#3b3f47' }, radii: { C: 0.12 },
    nodes: 'атомы углерода в плоских слоях (sp²)', bond: 'ковалентная в слое, слабая между слоями', props: 'мягкий, слоится, проводит ток вдоль слоёв', mp: '≈ 3700 °C (возгоняется)', examples: 'графит, графен',
  },
  {
    id: 'co2', name: 'Сухой лёд (CO₂)', kind: 'molecular', formula: 'CO2', molecule: true,
    basis: fcc.map((p) => ({ p, s: 'CO2' })),
    colors: { C: '#3b3f47', O: '#e0463a' }, radii: { C: 0.1, O: 0.11 },
    nodes: 'молекулы CO₂', bond: 'ковалентная внутри молекулы, слабое межмолекулярное притяжение между ними', props: 'легкоплавкие, летучие, мягкие', mp: 'возгоняется при −78 °C', examples: 'лёд H₂O, иод I₂, сахар, нафталин',
  },
]

const KIND_NAME: Record<Kind, string> = { ionic: 'Ионная решётка', atomic: 'Атомная решётка', metallic: 'Металлическая решётка', molecular: 'Молекулярная решётка' }

function build(lat: Lat, n: number): Site[] {
  if (lat.custom) return lat.custom(n)
  const out: Site[] = []
  const seen = new Set<string>()
  for (let i = -1; i <= n; i++) for (let j = -1; j <= n; j++) for (let k = -1; k <= n; k++) {
    for (const b of lat.basis) {
      const p: [number, number, number] = [b.p[0] + i, b.p[1] + j, b.p[2] + k]
      if (p.some((v) => v < -1e-6 || v > n + 1e-6)) continue
      const key = p.map((v) => v.toFixed(3)).join(',')
      if (seen.has(key)) continue
      seen.add(key)
      out.push({ p, s: b.s })
    }
  }
  return out
}

/** Share of an atom that belongs to the cell [0,1]³. */
function share(p: [number, number, number]) {
  const onFace = p.filter((v) => Math.abs(v) < 1e-6 || Math.abs(v - 1) < 1e-6).length
  return [1, 1 / 2, 1 / 4, 1 / 8][onFace]
}

export default function Crystal3D() {
  const [li, setLi] = useState(0)
  const [n, setN] = useState(1)
  const [cell, setCell] = useState(true)
  const [counting, setCounting] = useState(false)
  const [scale, setScale] = useState(1)
  const [sel, setSel] = useState<number | null>(null)
  const lat = LATS[li]
  const sites = useMemo(() => build(lat, n), [lat, n])
  const S = 1.6 // world units per cell edge
  const center = lat.custom ? [0.5 * n, 0.4, 0.5 * n] : [n / 2, n / 2, n / 2]
  const world = (p: [number, number, number]) => new THREE.Vector3((p[0] - center[0]) * S, (p[1] - center[1]) * S, (p[2] - center[2]) * S)

  // nearest-neighbour distance and bonds
  const { dmin, bonds } = useMemo(() => {
    let d = Infinity
    const pts = sites.map((s) => new THREE.Vector3(...s.p))
    for (let i = 0; i < Math.min(pts.length, 60); i++) for (let j = 0; j < pts.length; j++) if (i !== j) d = Math.min(d, pts[i].distanceTo(pts[j]))
    const b: [number, number][] = []
    if (lat.bonds) for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (pts[i].distanceTo(pts[j]) < d * 1.08) b.push([i, j])
    return { dmin: d, bonds: b }
  }, [sites, lat])

  const neighbours = useMemo(() => {
    if (sel === null || !sites[sel]) return []
    const p = new THREE.Vector3(...sites[sel].p)
    // for ionic lattices count unlike neighbours; otherwise nearest atoms
    const cand = sites.map((s, i) => ({ i, d: p.distanceTo(new THREE.Vector3(...s.p)), s: s.s })).filter((x) => x.i !== sel && (lat.kind !== 'ionic' || x.s !== sites[sel].s))
    const m = Math.min(...cand.map((c) => c.d))
    return cand.filter((c) => c.d < m * 1.05).map((c) => c.i)
  }, [sel, sites, lat])

  const counted = lat.custom || n !== 1 ? null : sites.reduce<Record<string, number>>((acc, s) => { acc[s.s] = (acc[s.s] ?? 0) + share(s.p); return acc }, {})

  return (
    <div className="grid gap-4" style={{ ['--accent' as string]: 'var(--ink-chem)' }}>
      <div className="flex flex-wrap gap-1">
        {LATS.map((l, i) => <button key={l.id} className={`btn btn-sm ${li === i ? 'btn-on' : ''}`} onClick={() => { setLi(i); setSel(null) }}>{l.name}</button>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Scene3D
          camera={[4.6, 3.4, 5.2]}
          height={480}
          autoRotate={sel === null}
          shadows={false}
          overlay={<div className="ui rounded border border-line bg-panel/90 px-3 py-2 text-sm backdrop-blur"><b>{KIND_NAME[lat.kind]}</b><div className="text-xs text-muted">нажмите на частицу — увидите её соседей</div></div>}
        >
          <group>
            {cell && !lat.custom && (
              <CellBox n={n} S={S} center={center} />
            )}
            {sites.map((s, i) => {
              const pos = world(s.p)
              const isSel = sel === i
              const isNb = neighbours.includes(i)
              const dim = sel !== null && !isSel && !isNb
              const fr = share(s.p)
              const showFrac = counting && n === 1 && !lat.custom
              if (s.s === 'CO2') {
                // molecule oriented along a body diagonal
                const dir = new THREE.Vector3(1, (i % 2 ? 1 : -1), (i % 3 ? 1 : -1)).normalize().multiplyScalar(0.22 * scale)
                return (
                  <group key={i} position={pos} onClick={(e) => { e.stopPropagation(); setSel(isSel ? null : i) }}>
                    <Stick a={dir.clone().negate()} b={dir} r={0.03} color="#9aa1b0" />
                    <mesh><sphereGeometry args={[lat.radii.C * scale, 20, 20]} /><meshStandardMaterial color={lat.colors.C} transparent opacity={dim ? 0.25 : 1} emissive={isSel ? '#ffaa33' : isNb ? '#33aaff' : '#000'} emissiveIntensity={0.6} /></mesh>
                    {[dir, dir.clone().negate()].map((d, j) => <mesh key={j} position={d}><sphereGeometry args={[lat.radii.O * scale, 20, 20]} /><meshStandardMaterial color={lat.colors.O} transparent opacity={dim ? 0.25 : 1} /></mesh>)}
                  </group>
                )
              }
              return (
                <mesh key={i} position={pos} onClick={(e) => { e.stopPropagation(); setSel(isSel ? null : i) }}>
                  <sphereGeometry args={[(lat.radii[s.s] ?? 0.2) * scale * (showFrac ? 0.8 : 1), 28, 28]} />
                  <meshStandardMaterial
                    color={showFrac ? FRAC_COLOR[String(fr)] : lat.colors[s.s]}
                    roughness={0.35}
                    metalness={lat.kind === 'metallic' ? 0.6 : 0.05}
                    transparent
                    opacity={dim ? 0.18 : 1}
                    emissive={isSel ? '#ffaa33' : isNb ? '#33aaff' : '#000000'}
                    emissiveIntensity={isSel || isNb ? 0.55 : 0}
                  />
                </mesh>
              )
            })}
            {bonds.map(([a, b], k) => <Stick key={k} a={world(sites[a].p)} b={world(sites[b].p)} r={0.035} color="#8a93a6" />)}
            {sel !== null && neighbours.map((j) => <Line key={j} points={[world(sites[sel].p), world(sites[j].p)]} color="#33aaff" lineWidth={2} />)}
            {lat.kind === 'metallic' && <ElectronGas n={n} S={S} />}
          </group>
        </Scene3D>

        <div className="grid content-start gap-3">
          <div className="rounded-md border border-line bg-panel p-4">
            <div className="font-serif text-2xl font-semibold">{lat.name}</div>
            <dl className="ui mt-3 grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm">
              <dt className="text-muted">В узлах</dt><dd>{lat.nodes}</dd>
              <dt className="text-muted">Связь</dt><dd>{lat.bond}</dd>
              <dt className="text-muted">Свойства</dt><dd>{lat.props}</dd>
              <dt className="text-muted">Плавление</dt><dd>{lat.mp}</dd>
              <dt className="text-muted">Ещё примеры</dt><dd>{lat.examples}</dd>
            </dl>
          </div>
          {!lat.custom && <Segmented value={String(n) as '1' | '2' | '3'} onChange={(v) => { setN(+v); setSel(null) }} options={[{ value: '1', label: '1 ячейка' }, { value: '2', label: '2×2×2' }, { value: '3', label: '3×3×3' }]} />}
          <Slider label="Размер частиц" value={scale} min={0.5} max={1.8} step={0.05} onChange={setScale} />
          {!lat.custom && <Toggle checked={cell} onChange={setCell} label="Рёбра элементарной ячейки" />}
          {!lat.custom && <Toggle checked={counting} onChange={(v) => { setCounting(v); if (v) setN(1) }} label="Сколько частиц приходится на ячейку" />}
          {counting && counted && (
            <div className="pop ui rounded-md border border-line bg-panel p-4 text-sm">
              <div className="mb-2 flex flex-wrap gap-3 text-xs">
                {[['0.125', 'вершина ⅛'], ['0.25', 'ребро ¼'], ['0.5', 'грань ½'], ['1', 'внутри 1']].map(([k, t]) => <span key={k} className="inline-flex items-center gap-1.5"><i className="inline-block h-3 w-3 rounded-full" style={{ background: FRAC_COLOR[k] }} />{t}</span>)}
              </div>
              {Object.entries(counted).map(([s, v]) => <div key={s}>На одну ячейку: <b className="font-mono">{ru(v, 2)}</b> {s === 'CO2' ? 'молекулы CO₂' : `атома ${s}`}</div>)}
              <p className="mt-2 text-muted">Атом в вершине принадлежит восьми ячейкам, на грани — двум, на ребре — четырём.</p>
            </div>
          )}
          {sel !== null && (
            <div className="pop ui rounded-md border border-[#33aaff] p-4 text-sm">
              Координационное число: <b className="font-mono text-lg">{neighbours.length}</b>
              <div className="text-muted">{lat.kind === 'ionic' ? `столько противоионов окружает выбранный ион` : 'столько ближайших соседей у выбранной частицы'} (в блоке на краю их может быть меньше — выберите частицу в центре).</div>
              <div className="mt-1 text-muted">Расстояние до соседа: {ru(dmin * (lat.custom ? 1 : 1), 3)} ребра ячейки.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

const FRAC_COLOR: Record<string, string> = { '0.125': '#f2c94c', '0.25': '#e8723c', '0.5': '#3b82f6', '1': '#22a884' }

function CellBox({ n, S, center }: { n: number; S: number; center: number[] }) {
  const lines: [THREE.Vector3, THREE.Vector3][] = []
  const v = (x: number, y: number, z: number) => new THREE.Vector3((x - center[0]) * S, (y - center[1]) * S, (z - center[2]) * S)
  for (let a = 0; a <= n; a++) for (let b = 0; b <= n; b++) {
    lines.push([v(0, a, b), v(n, a, b)], [v(a, 0, b), v(a, n, b)], [v(a, b, 0), v(a, b, n)])
  }
  return <>{lines.map((l, i) => <Line key={i} points={l} color="#9aa1b0" lineWidth={1} transparent opacity={0.6} dashed={false} />)}</>
}

/** Drifting electrons for metallic lattices. */
function ElectronGas({ n, S }: { n: number; S: number }) {
  const pts = useMemo(() => Array.from({ length: 30 * n }, () => new THREE.Vector3((Math.random() - 0.5) * n * S, (Math.random() - 0.5) * n * S, (Math.random() - 0.5) * n * S)), [n, S])
  return (
    <group>
      {pts.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.04, 8, 8]} /><meshBasicMaterial color="#f2c94c" /></mesh>)}
    </group>
  )
}
